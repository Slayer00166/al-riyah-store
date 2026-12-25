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
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

function cleanString(value, maxLength = 500) {
  return String(value ?? '').trim().slice(0, maxLength);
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
    instagram_url: instagramUrl,
  };
}

export function createApp({
  db,
  uploadsDir = path.join(__dirname, '..', 'data', 'uploads'),
  staticDir = path.join(__dirname, '..', 'dist'),
} = {}) {
  if (!db) throw new Error('createApp requires a database connection.');

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN || '';
  const useBlob = Boolean(blobToken || process.env.BLOB_STORE_ID);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const storage = useBlob
    ? multer.memoryStorage()
    : multer.diskStorage({
        destination: (_req, _file, callback) => {
          try {
            fs.mkdirSync(uploadsDir, { recursive: true });
            callback(null, uploadsDir);
          } catch (error) {
            callback(error);
          }
        },
        filename: (_req, file, callback) => {
          const extension = IMAGE_TYPES[file.mimetype] || 'jpg';
          callback(null, `${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${extension}`);
        },
      });
  const upload = multer({
    storage,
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

  app.post('/api/admin/upload', (req, res, next) => {
    upload.single('image')(req, res, async (error) => {
      if (error) return next(error);
      if (!req.file) return res.status(400).json({ error: 'Please choose an image to upload.' });
      try {
        if (useBlob) {
          const extension = IMAGE_TYPES[req.file.mimetype] || 'jpg';
          const filename = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${extension}`;
          const blobOptions = {
            access: 'public',
            contentType: req.file.mimetype,
            addRandomSuffix: false,
          };
          if (blobToken) blobOptions.token = blobToken;
          const blob = await put(`uploads/${filename}`, req.file.buffer, blobOptions);
          return res.status(201).json({ url: blob.url });
        }
        return res.status(201).json({ url: `/uploads/${req.file.filename}` });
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

  app.delete('/api/admin/products/:id', async (req, res) => {
    const product = await deleteProduct(db, req.params.id);
    if (!product) return res.status(404).json({ error: 'Piece not found.' });
    return res.json({ deleted: true, id: product.id });
  });

  app.post('/api/orders', async (req, res) => {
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
