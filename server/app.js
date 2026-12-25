import express from 'express';
import multer from 'multer';
import { put } from '@vercel/blob';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ORDER_STATUSES,
  STOCK_STATUSES,
  ValidationError,
  createOrder,
  createProduct,
  deleteOrder,
  deleteProduct,
  getProduct,
  listOrders,
  listProducts,
  updateOrderStatus,
  updateProduct,
  updateProductStock,
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SESSION_COOKIE = 'alriyah_studio';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: 'image/png', ext: 'png' };
  }
  const head6 = buffer.subarray(0, 6).toString('latin1');
  if (head6 === 'GIF87a' || head6 === 'GIF89a') return { mime: 'image/gif', ext: 'gif' };
  if (buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' };
  }
  if (buffer.subarray(4, 8).toString('latin1') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('latin1');
    if (['avif', 'avis', 'heic', 'heix', 'mif1', 'msf1'].includes(brand)) return { mime: 'image/avif', ext: 'avif' };
  }
  return null;
}

function createRateLimiter({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const key = forwarded || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (hits.get(key) || []).filter((stamp) => stamp > cutoff);
    if (recent.length >= max) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000))));
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      for (const [entry, stamps] of hits) {
        if (!stamps.some((stamp) => stamp > cutoff)) hits.delete(entry);
      }
    }
    return next();
  };
}

function parseCookies(header) {
  const cookies = {};
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    const raw = part.slice(index + 1).trim();
    try {
      cookies[name] = decodeURIComponent(raw);
    } catch {
      cookies[name] = raw;
    }
  }
  return cookies;
}

function safeEqual(a, b) {
  const left = crypto.createHash('sha256').update(String(a)).digest();
  const right = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

function isSameOriginRequest(req) {
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  let originHost = '';
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return Boolean(host) && originHost === host;
}

function cleanString(value, maxLength = 500) {
  return String(value ?? '').trim().slice(0, maxLength);
}

function normalizeStockQuantity(value) {
  if (value === undefined || value === null || value === '') return null;
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 100000) {
    throw new ValidationError('Stock quantity must be a whole number from 0 to 100,000, or left blank.');
  }
  return quantity;
}

function isSafeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeProductInput(body = {}) {
  const name = cleanString(body.name, 120);
  const category = cleanString(body.category, 60);
  const description = cleanString(body.description, 2000);
  const fabric = cleanString(body.fabric, 180);
  const badge = cleanString(body.badge, 40);
  const imageUrl = cleanString(body.image_url, 1000);
  const instagramUrl = cleanString(body.instagram_url, 1000);
  const price = Number(body.price);
  const stockStatus = cleanString(body.stock_status, 30) || 'in_stock';

  if (name.length < 2) throw new ValidationError('Piece name must be at least 2 characters.');
  if (category.length < 2) throw new ValidationError('Please add a category.');
  if (!Number.isFinite(price) || !Number.isInteger(price) || price < 0 || price > 10000000) {
    throw new ValidationError('Price must be a whole number between 0 and 10,000,000.');
  }
  if (description.length < 10) throw new ValidationError('Description must be at least 10 characters.');
  if (!STOCK_STATUSES.includes(stockStatus)) throw new ValidationError('Please choose a valid availability status.');

  if (!imageUrl) throw new ValidationError('Please add a product image.');
  const isLocalImage = imageUrl.startsWith('/') && !imageUrl.startsWith('//');
  if (!isLocalImage && !isSafeHttpUrl(imageUrl)) {
    throw new ValidationError('Image must be an uploaded file, a site path, or a full http(s) URL.');
  }

  if (instagramUrl) {
    let host = '';
    try {
      host = new URL(instagramUrl).hostname.toLowerCase();
    } catch {
      host = '';
    }
    if (!isSafeHttpUrl(instagramUrl) || !(host === 'instagram.com' || host.endsWith('.instagram.com'))) {
      throw new ValidationError('Instagram link must be a full instagram.com URL.');
    }
  }

  let rawSizes = body.sizes;
  if (typeof rawSizes === 'string') rawSizes = rawSizes.split(',');
  if (!Array.isArray(rawSizes)) rawSizes = [];
  const sizes = [...new Set(rawSizes.map((size) => cleanString(size, 30)).filter(Boolean))];
  if (sizes.length === 0) throw new ValidationError('Add at least one size or option (for example: One Size).');
  if (sizes.length > 10) throw new ValidationError('Please use 10 or fewer size options.');

  return {
    name,
    category,
    price,
    description,
    fabric,
    sizes,
    badge,
    image_url: imageUrl,
    stock_status: stockStatus,
    stock_quantity: normalizeStockQuantity(body.stock_quantity),
    instagram_url: instagramUrl,
  };
}

export function createApp({
  db,
  uploadsDir = path.join(__dirname, '..', 'data', 'uploads'),
  staticDir = path.join(__dirname, '..', 'dist'),
  adminId = process.env.ADMIN_ID || '',
  adminPassword = process.env.ADMIN_PASSWORD || '',
  sessionSecret = process.env.ADMIN_SESSION_SECRET || '',
} = {}) {
  if (!db) throw new Error('createApp requires a database connection.');

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN || '';
  const useBlob = Boolean(blobToken || process.env.BLOB_STORE_ID);

  // Admin credentials live only in server-side env vars; nothing is sent to or bundled in the browser.
  const studioConfigured = Boolean(adminId && adminPassword);
  const sessionKey = crypto
    .createHmac('sha256', sessionSecret || `${adminId}\u0000${adminPassword}`)
    .update('al-riyah-studio-session-v1')
    .digest();

  function createSessionToken() {
    const now = Date.now();
    const payload = Buffer.from(
      JSON.stringify({ sub: adminId, iat: now, exp: now + SESSION_TTL_MS, nonce: crypto.randomBytes(8).toString('hex') }),
    ).toString('base64url');
    const signature = crypto.createHmac('sha256', sessionKey).update(payload).digest('base64url');
    return `${payload}.${signature}`;
  }

  function readSession(req) {
    if (!studioConfigured) return null;
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
    if (!token) return null;
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return null;
    const expected = crypto.createHmac('sha256', sessionKey).update(payload).digest('base64url');
    if (!safeEqual(signature, expected)) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (!data || data.sub !== adminId || typeof data.exp !== 'number' || data.exp <= Date.now()) return null;
      return data;
    } catch {
      return null;
    }
  }

  function sessionCookie(req, value, maxAgeSeconds) {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    const secure = req.secure || forwardedProto === 'https';
    return [
      `${SESSION_COOKIE}=${value}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${maxAgeSeconds}`,
      ...(secure ? ['Secure'] : []),
    ].join('; ');
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
    if (req.path === '/admin' || req.path.startsWith('/admin/') || req.path.startsWith('/api')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  // State-changing requests must come from the site itself, never a third-party page.
  app.use('/api', (req, res, next) => {
    if (MUTATING_METHODS.has(req.method) && !isSameOriginRequest(req)) {
      return res.status(403).json({ error: 'Cross-site requests are not allowed.' });
    }
    return next();
  });

  app.use('/api/admin', createRateLimiter({ windowMs: 10 * 60 * 1000, max: 150 }));
  const loginLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 10 });
  const orderLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 4 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, callback) => {
      if (!IMAGE_TYPES[file.mimetype]) {
        return callback(new ValidationError('Please upload a JPG, PNG, WEBP, GIF or AVIF image.'));
      }
      return callback(null, true);
    },
  });

  app.use('/uploads', express.static(uploadsDir, { fallthrough: true, maxAge: '7d', index: false }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'al-riyah-storefront', time: new Date().toISOString() });
  });

  app.get('/api/products', async (req, res) => {
    const category = cleanString(req.query.category, 60).toLowerCase();
    const query = cleanString(req.query.q, 80).toLowerCase();
    let products = await listProducts(db);
    if (category && category !== 'all') {
      products = products.filter((product) => product.category.toLowerCase() === category);
    }
    if (query) {
      products = products.filter((product) =>
        [product.name, product.category, product.fabric, product.description]
          .join(' ')
          .toLowerCase()
          .includes(query),
      );
    }
    res.json({ products });
  });

  app.get('/api/products/:id', async (req, res) => {
    const product = await getProduct(db, req.params.id);
    if (!product) return res.status(404).json({ error: 'Piece not found.' });
    return res.json({ product });
  });

  app.get('/api/admin/session', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ authenticated: Boolean(readSession(req)) });
  });

  app.post('/api/admin/login', loginLimiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!studioConfigured) {
      return res.status(503).json({ error: 'Studio login is not set up yet.' });
    }
    const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!id || !password) {
      return res.status(400).json({ error: 'Please enter your studio ID and password.' });
    }
    if (id.length > 200 || password.length > 400) {
      return res.status(401).json({ error: 'That ID or password is not correct.' });
    }
    const idMatches = safeEqual(id, adminId);
    const passwordMatches = safeEqual(password, adminPassword);
    if (!idMatches || !passwordMatches) {
      return res.status(401).json({ error: 'That ID or password is not correct.' });
    }
    res.setHeader('Set-Cookie', sessionCookie(req, createSessionToken(), Math.floor(SESSION_TTL_MS / 1000)));
    return res.json({ authenticated: true });
  });

  app.post('/api/admin/logout', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Set-Cookie', sessionCookie(req, '', 0));
    res.json({ ok: true });
  });

  // Orders, customer details and catalogue edits are private: they need a valid studio session.
  app.use('/api/admin', (req, res, next) => {
    if (!readSession(req)) {
      return res.status(401).json({ error: 'Please sign in to the studio.' });
    }
    res.setHeader('Cache-Control', 'no-store');
    return next();
  });

  app.post('/api/admin/upload', (req, res, next) => {
    upload.single('image')(req, res, async (error) => {
      if (error) return next(error);
      if (!req.file) return res.status(400).json({ error: 'Please choose an image to upload.' });
      const detected = detectImageType(req.file.buffer);
      if (!detected) {
        return res.status(400).json({ error: 'That file is not a valid JPG, PNG, WEBP, GIF or AVIF image.' });
      }
      try {
        const filename = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${detected.ext}`;
        if (useBlob) {
          const blobOptions = {
            access: 'public',
            contentType: detected.mime,
            addRandomSuffix: false,
          };
          if (blobToken) blobOptions.token = blobToken;
          const blob = await put(`uploads/${filename}`, req.file.buffer, blobOptions);
          return res.status(201).json({ url: blob.url });
        }
        await fs.promises.mkdir(uploadsDir, { recursive: true });
        await fs.promises.writeFile(path.join(uploadsDir, filename), req.file.buffer);
        return res.status(201).json({ url: `/uploads/${filename}` });
      } catch (uploadError) {
        return next(uploadError);
      }
    });
  });

  app.post('/api/admin/products', async (req, res) => {
    const input = normalizeProductInput(req.body);
    const product = await createProduct(db, input);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', async (req, res) => {
    const input = normalizeProductInput(req.body);
    const product = await updateProduct(db, req.params.id, input);
    if (!product) return res.status(404).json({ error: 'Piece not found.' });
    return res.json({ product });
  });

  app.patch('/api/admin/products/:id/stock', async (req, res) => {
    const body = req.body || {};
    const input = {};
    if ('stock_status' in body) {
      const stockStatus = cleanString(body.stock_status, 30);
      if (!STOCK_STATUSES.includes(stockStatus)) {
        throw new ValidationError('Please choose a valid availability status.');
      }
      input.stock_status = stockStatus;
    }
    if ('stock_quantity' in body) {
      input.stock_quantity = normalizeStockQuantity(body.stock_quantity);
    }
    if (Object.keys(input).length === 0) {
      throw new ValidationError('Choose a status or a quantity to update.');
    }
    const product = await updateProductStock(db, req.params.id, input);
    if (!product) return res.status(404).json({ error: 'Piece not found.' });
    return res.json({ product });
  });

  app.delete('/api/admin/products/:id', async (req, res) => {
    const product = await deleteProduct(db, req.params.id);
    if (!product) return res.status(404).json({ error: 'Piece not found.' });
    return res.json({ deleted: true, id: product.id });
  });

  app.post('/api/orders', orderLimiter, async (req, res) => {
    const order = await createOrder(db, req.body || {});
    res.status(201).json({ order });
  });

  app.get('/api/admin/orders', async (_req, res) => {
    const orders = await listOrders(db);
    res.json({
      orders,
      statuses: ORDER_STATUSES,
      counts: {
        total: orders.length,
        new: orders.filter((order) => order.status === 'new').length,
        open: orders.filter((order) => ['new', 'confirmed'].includes(order.status)).length,
      },
    });
  });

  app.patch('/api/admin/orders/:id', async (req, res) => {
    const order = await updateOrderStatus(db, req.params.id, String(req.body?.status || ''));
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json({ order });
  });

  app.delete('/api/admin/orders/:id', async (req, res) => {
    const order = await deleteOrder(db, req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json({ deleted: true, id: order.id });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const indexFile = path.join(staticDir, 'index.html');
  if (fs.existsSync(staticDir)) {
    app.use(express.static(staticDir, { index: false, maxAge: '1h' }));
  }
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    if (req.path.startsWith('/uploads') || req.path.startsWith('/api')) return next();
    if (!fs.existsSync(indexFile)) {
      return res.status(404).send('Frontend build not found. Run "npm run build" first.');
    }
    return res.sendFile(indexFile);
  });

  // eslint-disable-next-line no-unused-vars
  app.use((error, _req, res, _next) => {
    if (res.headersSent) return undefined;
    if (error instanceof ValidationError) {
      return res.status(error.status || 400).json({ error: error.message });
    }
    if (error?.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Image is too large. Please upload one under 4 MB.' });
    }
    if (error?.code === 'LIMIT_UNEXPECTED_FILE' || error?.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Please upload one image at a time.' });
    }
    console.error('[al-riyah] request failed:', error);
    return res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  });

  return app;
}
