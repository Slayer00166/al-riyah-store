import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedProducts } from './seed-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'alriyah.db');

export const ORDER_STATUSES = ['new', 'confirmed', 'shipped', 'completed', 'cancelled'];
export const STOCK_STATUSES = ['in_stock', 'made_to_order', 'sold_out'];

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
  }
}

export function slugify(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'piece';
}

function nowIso() {
  return new Date().toISOString();
}

function rowToProduct(row) {
  if (!row) return null;
  let sizes = [];
  try {
    const parsed = JSON.parse(row.sizes);
    if (Array.isArray(parsed)) sizes = parsed.map(String);
  } catch {
    sizes = [];
  }
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    description: row.description,
    fabric: row.fabric || '',
    sizes,
    badge: row.badge || '',
    image_url: row.image_url,
    stock_status: row.stock_status,
    instagram_url: row.instagram_url || '',
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function openDatabase({ dbPath = process.env.DB_PATH || DEFAULT_DB_PATH, seed = true } = {}) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL CHECK (price >= 0),
      description TEXT NOT NULL,
      fabric TEXT NOT NULL DEFAULT '',
      sizes TEXT NOT NULL,
      badge TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      stock_status TEXT NOT NULL DEFAULT 'in_stock',
      instagram_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL,
      country TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      subtotal INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      size TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      image_url TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
  `);

  if (seed) {
    const { count } = db.prepare('SELECT COUNT(*) AS count FROM products').get();
    if (Number(count) === 0) {
      const insert = db.prepare(`
        INSERT INTO products (
          slug, name, category, price, description, fabric, sizes, badge,
          image_url, stock_status, instagram_url, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const timestamp = nowIso();
      db.exec('BEGIN');
      try {
        seedProducts.forEach((product, index) => {
          insert.run(
            slugify(product.name),
            product.name,
            product.category,
            product.price,
            product.description,
            product.fabric,
            JSON.stringify(product.sizes),
            product.badge,
            product.image_url,
            product.stock_status,
            product.instagram_url,
            index + 1,
            timestamp,
            timestamp,
          );
        });
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  }

  return db;
}

export function listProducts(db) {
  return db
    .prepare('SELECT * FROM products ORDER BY sort_order ASC, id ASC')
    .all()
    .map(rowToProduct);
}

export function getProduct(db, id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  return rowToProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(numericId));
}

function uniqueSlug(db, name) {
  const base = slugify(name);
  let candidate = base;
  let suffix = 2;
  const exists = db.prepare('SELECT 1 AS found FROM products WHERE slug = ?');
  while (exists.get(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function serializeSizes(sizes) {
  return JSON.stringify(Array.isArray(sizes) && sizes.length ? sizes : ['One Size']);
}

export function createProduct(db, input) {
  const timestamp = nowIso();
  const { next } = db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM products').get();
  const result = db
    .prepare(`
      INSERT INTO products (
        slug, name, category, price, description, fabric, sizes, badge,
        image_url, stock_status, instagram_url, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      uniqueSlug(db, input.name),
      input.name,
      input.category,
      input.price,
      input.description,
      input.fabric || '',
      serializeSizes(input.sizes),
      input.badge || '',
      input.image_url,
      input.stock_status || 'in_stock',
      input.instagram_url || '',
      Number(next),
      timestamp,
      timestamp,
    );
  return getProduct(db, Number(result.lastInsertRowid));
}

export function updateProduct(db, id, input) {
  const existing = getProduct(db, id);
  if (!existing) return null;
  db.prepare(`
    UPDATE products SET
      name = ?, category = ?, price = ?, description = ?, fabric = ?, sizes = ?,
      badge = ?, image_url = ?, stock_status = ?, instagram_url = ?, updated_at = ?
    WHERE id = ?
  `).run(
    input.name,
    input.category,
    input.price,
    input.description,
    input.fabric || '',
    serializeSizes(input.sizes),
    input.badge || '',
    input.image_url,
    input.stock_status || 'in_stock',
    input.instagram_url || '',
    nowIso(),
    existing.id,
  );
  return getProduct(db, existing.id);
}

export function deleteProduct(db, id) {
  const existing = getProduct(db, id);
  if (!existing) return null;
  db.prepare('DELETE FROM products WHERE id = ?').run(existing.id);
  return existing;
}

function orderReference(db) {
  const date = new Date();
  const stamp = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}`;
  const exists = db.prepare('SELECT 1 AS found FROM orders WHERE reference = ?');
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const reference = `AR-${stamp}-${crypto.randomBytes(3).toString('hex').slice(0, 4).toUpperCase()}`;
    if (!exists.get(reference)) return reference;
  }
  return `AR-${stamp}-${Date.now().toString(36).toUpperCase()}`;
}

function normalizeOrderItems(db, rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ValidationError('Your bag is empty.');
  }

  const merged = new Map();
  for (const item of rawItems.slice(0, 40)) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('One of the pieces in your bag is no longer available.');
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new ValidationError('Each piece can be ordered in a quantity from 1 to 20.');
    }
    const product = getProduct(db, productId);
    if (!product) {
      throw new ValidationError('One of the pieces in your bag is no longer available. Please refresh your bag.');
    }
    if (product.stock_status === 'sold_out') {
      throw new ValidationError(`${product.name} is currently sold out.`);
    }
    const size = String(item?.size || '').trim() || product.sizes[0];
    if (!product.sizes.includes(size)) {
      throw new ValidationError(`Please choose an available size for ${product.name}.`);
    }
    const key = `${product.id}::${size}`;
    const current = merged.get(key);
    if (current) {
      current.quantity = Math.min(20, current.quantity + quantity);
    } else {
      merged.set(key, {
        productId: product.id,
        productName: product.name,
        size,
        unitPrice: product.price,
        quantity,
        imageUrl: product.image_url,
      });
    }
  }

  const items = [...merged.values()];
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  if (totalQuantity > 40) {
    throw new ValidationError('Please split orders of more than 40 pieces into separate requests on WhatsApp.');
  }
  return items;
}

export function createOrder(db, payload) {
  const customer = payload?.customer || {};
  const customerName = String(customer.name || '').trim();
  const phone = String(customer.phone || '').trim();
  const city = String(customer.city || '').trim();
  const country = String(customer.country || 'Pakistan').trim() || 'Pakistan';
  const note = String(customer.note || '').trim();

  if (customerName.length < 2 || customerName.length > 80) {
    throw new ValidationError('Please enter your full name.');
  }
  if (city.length < 2 || city.length > 80) {
    throw new ValidationError('Please enter your city.');
  }
  if (country.length < 2 || country.length > 80) {
    throw new ValidationError('Please enter your country.');
  }
  if (phone && !/^[+\d][\d\s\-()]{6,23}$/.test(phone)) {
    throw new ValidationError('Please enter a valid phone number, or leave it blank.');
  }
  if (note.length > 600) {
    throw new ValidationError('Please keep your order note under 600 characters.');
  }

  const items = normalizeOrderItems(db, payload?.items);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const reference = orderReference(db);
  const createdAt = nowIso();

  db.exec('BEGIN');
  try {
    const result = db
      .prepare(`
        INSERT INTO orders (reference, customer_name, phone, city, country, note, subtotal, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)
      `)
      .run(reference, customerName, phone, city, country, note, subtotal, createdAt);
    const orderId = Number(result.lastInsertRowid);
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, size, unit_price, quantity, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of items) {
      insertItem.run(
        orderId,
        item.productId,
        item.productName,
        item.size,
        item.unitPrice,
        item.quantity,
        item.imageUrl,
      );
    }
    db.exec('COMMIT');
    return getOrder(db, orderId);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function rowToOrder(row, items = []) {
  if (!row) return null;
  return {
    id: Number(row.id),
    reference: row.reference,
    customer_name: row.customer_name,
    phone: row.phone || '',
    city: row.city,
    country: row.country,
    note: row.note || '',
    subtotal: Number(row.subtotal),
    status: row.status,
    created_at: row.created_at,
    items: items.map((item) => ({
      id: Number(item.id),
      product_id: item.product_id === null ? null : Number(item.product_id),
      product_name: item.product_name,
      size: item.size,
      unit_price: Number(item.unit_price),
      quantity: Number(item.quantity),
      image_url: item.image_url || '',
    })),
  };
}

export function getOrder(db, id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(numericId);
  if (!row) return null;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC').all(numericId);
  return rowToOrder(row, items);
}

export function listOrders(db) {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC').all();
  if (rows.length === 0) return [];
  const items = db.prepare('SELECT * FROM order_items ORDER BY id ASC').all();
  const byOrder = new Map();
  for (const item of items) {
    const key = Number(item.order_id);
    if (!byOrder.has(key)) byOrder.set(key, []);
    byOrder.get(key).push(item);
  }
  return rows.map((row) => rowToOrder(row, byOrder.get(Number(row.id)) || []));
}

export function updateOrderStatus(db, id, status) {
  if (!ORDER_STATUSES.includes(status)) {
    throw new ValidationError('Unknown order status.');
  }
  const existing = getOrder(db, id);
  if (!existing) return null;
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, existing.id);
  return getOrder(db, existing.id);
}

export function deleteOrder(db, id) {
  const existing = getOrder(db, id);
  if (!existing) return null;
  db.prepare('DELETE FROM orders WHERE id = ?').run(existing.id);
  return existing;
}
