import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from './app.js';
import { openDatabase } from './db.js';

let db;
let server;
let baseUrl;
let tempDir;
let uploadsDir;

async function call(method, route, { body, headers = {} } = {}) {
  const requestHeaders = { ...headers };
  if (body !== undefined && !(body instanceof FormData)) requestHeaders['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { response, data };
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'al-riyah-test-'));
  uploadsDir = path.join(tempDir, 'uploads');
  db = await openDatabase({ dbPath: ':memory:', seed: true });
  const app = createApp({
    db,
    uploadsDir,
    staticDir: path.join(tempDir, 'no-dist'),
  });
  server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('health check and seeded catalogue are available', async () => {
  const health = await call('GET', '/api/health');
  assert.equal(health.response.status, 200);
  assert.equal(health.data.ok, true);

  const { response, data } = await call('GET', '/api/products');
  assert.equal(response.status, 200);
  assert.equal(data.products.length, 10);
  const shawl = data.products.find((product) => product.name === 'Mehr Ajrak Silk Shawl');
  assert.ok(shawl);
  assert.deepEqual(shawl.sizes, ['One Size']);
  assert.equal(shawl.price, 18900);

  const single = await call('GET', `/api/products/${shawl.id}`);
  assert.equal(single.response.status, 200);
  assert.equal(single.data.product.name, 'Mehr Ajrak Silk Shawl');

  const missing = await call('GET', '/api/products/99999');
  assert.equal(missing.response.status, 404);
});

test('studio routes are public and need no password', async () => {
  const create = await call('POST', '/api/admin/products', {
    body: {
      name: 'Public Studio Piece',
      category: 'Test',
      price: 1000,
      description: 'Created from the open studio without any sign-in.',
      sizes: ['One Size'],
      image_url: '/images/instagram/profile.jpg',
    },
  });
  assert.equal(create.response.status, 201);
  assert.equal(create.data.product.name, 'Public Studio Piece');

  const orders = await call('GET', '/api/admin/orders');
  assert.equal(orders.response.status, 200);
  assert.equal(Array.isArray(orders.data.orders), true);

  const removed = await call('DELETE', `/api/admin/products/${create.data.product.id}`);
  assert.equal(removed.response.status, 200);

  for (const route of ['/api/admin/login', '/api/admin/logout', '/api/admin/session']) {
    const response = await fetch(`${baseUrl}${route}`, { method: route.endsWith('session') ? 'GET' : 'POST' });
    assert.equal(response.status, 404);
  }
});

test('studio can create, update, validate and delete a product', async () => {
  const invalid = await call('POST', '/api/admin/products', {
    body: { name: 'X', category: '', price: -5, description: 'short', sizes: [], image_url: '' },
  });
  assert.equal(invalid.response.status, 400);

  const payload = {
    name: 'Test Noor Stole',
    category: 'Stoles',
    price: 4500,
    description: 'A lightweight hand-block stole created by the automated test suite.',
    fabric: 'Silk',
    sizes: 'One Size, Custom',
    badge: 'Test',
    image_url: '/images/instagram/highlight-04.jpg',
    stock_status: 'in_stock',
    instagram_url: 'https://www.instagram.com/al_riyah/',
  };
  const created = await call('POST', '/api/admin/products', { body: payload });
  assert.equal(created.response.status, 201);
  const id = created.data.product.id;
  assert.deepEqual(created.data.product.sizes, ['One Size', 'Custom']);
  assert.match(created.data.product.slug, /^test-noor-stole/);

  const updated = await call('PUT', `/api/admin/products/${id}`, {
    body: { ...payload, name: 'Test Noor Stole Updated', price: 5200, sizes: ['One Size'] },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.product.name, 'Test Noor Stole Updated');
  assert.equal(updated.data.product.price, 5200);

  const badInstagram = await call('PUT', `/api/admin/products/${id}`, {
    body: { ...payload, instagram_url: 'javascript:alert(1)' },
  });
  assert.equal(badInstagram.response.status, 400);

  const removed = await call('DELETE', `/api/admin/products/${id}`);
  assert.equal(removed.response.status, 200);
  const lookup = await call('GET', `/api/products/${id}`);
  assert.equal(lookup.response.status, 404);
});

test('studio can upload an image and serve it back', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgQIAH6kAAAAASUVORK5CYII=',
    'base64');
  const form = new FormData();
  form.append('image', new Blob([png], { type: 'image/png' }), 'swatch.png');
  const uploaded = await call('POST', '/api/admin/upload', { body: form });
  assert.equal(uploaded.response.status, 201);
  assert.match(uploaded.data.url, /^\/uploads\/.+\.png$/);

  const served = await fetch(`${baseUrl}${uploaded.data.url}`);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');

  const rejectedForm = new FormData();
  rejectedForm.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'notes.txt');
  const rejected = await call('POST', '/api/admin/upload', { body: rejectedForm });
  assert.equal(rejected.response.status, 400);
});

test('orders validate input, price server-side, and manage their lifecycle', async () => {
  const products = (await call('GET', '/api/products')).data.products;
  const shawl = products.find((product) => product.name === 'Mehr Ajrak Silk Shawl');
  const kaftan = products.find((product) => product.name === 'Noor Silk Kaftan');

  const empty = await call('POST', '/api/orders', {
    body: { customer: { name: 'Ayesha Khan', city: 'Lahore' }, items: [] },
  });
  assert.equal(empty.response.status, 400);

  const badSize = await call('POST', '/api/orders', {
    body: {
      customer: { name: 'Ayesha Khan', city: 'Lahore' },
      items: [{ productId: kaftan.id, size: 'XXXL', quantity: 1 }],
    },
  });
  assert.equal(badSize.response.status, 400);
  assert.match(badSize.data.error, /available size/i);

  const created = await call('POST', '/api/orders', {
    body: {
      customer: { name: 'Ayesha Khan', city: 'Lahore', country: 'Pakistan', note: 'Gift wrap please' },
      items: [
        { productId: shawl.id, size: 'One Size', quantity: 1, unitPrice: 1 },
        { productId: kaftan.id, size: 'M', quantity: 2, unitPrice: 1 },
      ],
    },
  });
  assert.equal(created.response.status, 201);
  const order = created.data.order;
  assert.match(order.reference, /^AR-\d{8}-[A-Z0-9]{4}$/);
  assert.equal(order.subtotal, shawl.price + kaftan.price * 2);
  assert.equal(order.status, 'new');
  assert.equal(order.items.length, 2);
  assert.equal(order.items[1].size, 'M');

  const list = await call('GET', '/api/admin/orders');
  assert.equal(list.response.status, 200);
  assert.ok(list.data.orders.some((entry) => entry.id === order.id));

  const patched = await call('PATCH', `/api/admin/orders/${order.id}`, {
    body: { status: 'shipped' },
  });
  assert.equal(patched.response.status, 200);
  assert.equal(patched.data.order.status, 'shipped');

  const badStatus = await call('PATCH', `/api/admin/orders/${order.id}`, {
    body: { status: 'lost-in-post' },
  });
  assert.equal(badStatus.response.status, 400);

  const removed = await call('DELETE', `/api/admin/orders/${order.id}`);
  assert.equal(removed.response.status, 200);
  const afterDelete = await call('GET', '/api/admin/orders');
  assert.equal(afterDelete.data.orders.some((entry) => entry.id === order.id), false);
});

test('sold-out pieces cannot be ordered and stock status is editable', async () => {
  const products = (await call('GET', '/api/products')).data.products;
  const kurta = products.find((product) => product.name === 'Raat Ajrak Kurta');
  const updated = await call('PUT', `/api/admin/products/${kurta.id}`, {
    body: { ...kurta, stock_status: 'sold_out' },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.product.stock_status, 'sold_out');

  const blocked = await call('POST', '/api/orders', {
    body: {
      customer: { name: 'Ayesha Khan', city: 'Lahore' },
      items: [{ productId: kurta.id, size: 'M', quantity: 1 }],
    },
  });
  assert.equal(blocked.response.status, 400);
  assert.match(blocked.data.error, /sold out/i);

  await call('PUT', `/api/admin/products/${kurta.id}`, {
    body: { ...kurta, stock_status: 'made_to_order' },
  });
});

test('deleting a product keeps historical order item details intact', async () => {
  const products = (await call('GET', '/api/products')).data.products;
  const piece = products.find((product) => product.name === 'Surkh Ajrak Applique Kurta');
  const created = await call('POST', '/api/orders', {
    body: {
      customer: { name: 'Hamza Ali', city: 'Islamabad' },
      items: [{ productId: piece.id, size: 'L', quantity: 1 }],
    },
  });
  assert.equal(created.response.status, 201);
  const orderId = created.data.order.id;

  const removed = await call('DELETE', `/api/admin/products/${piece.id}`);
  assert.equal(removed.response.status, 200);

  const orders = (await call('GET', '/api/admin/orders')).data.orders;
  const found = orders.find((entry) => entry.id === orderId);
  assert.ok(found);
  assert.equal(found.items[0].product_name, 'Surkh Ajrak Applique Kurta');
  assert.equal(found.items[0].product_id, null);
  await call('DELETE', `/api/admin/orders/${orderId}`);
});
