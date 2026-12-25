import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from './app.js';
import { openDatabase } from './db.js';

const TEST_ADMIN_ID = 'studio-admin';
const TEST_ADMIN_PASSWORD = 'test-studio-pass-9x';
const TEST_SESSION_SECRET = 'test-session-secret';

let db;
let server;
let baseUrl;
let tempDir;
let uploadsDir;
let adminCookie;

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

function cookieHeader(response) {
  const [first] = response.headers.getSetCookie();
  assert.ok(first, 'response should set a cookie');
  return first;
}

function adminHeaders(extra = {}) {
  return { Cookie: adminCookie, ...extra };
}

function callAdmin(method, route, options = {}) {
  return call(method, route, { ...options, headers: adminHeaders(options.headers) });
}

async function signIn(overrides = {}) {
  return call('POST', '/api/admin/login', {
    body: { id: TEST_ADMIN_ID, password: TEST_ADMIN_PASSWORD },
    ...overrides,
  });
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'al-riyah-test-'));
  uploadsDir = path.join(tempDir, 'uploads');
  db = await openDatabase({ dbPath: ':memory:', seed: true });
  const app = createApp({
    db,
    uploadsDir,
    staticDir: path.join(tempDir, 'no-dist'),
    adminId: TEST_ADMIN_ID,
    adminPassword: TEST_ADMIN_PASSWORD,
    sessionSecret: TEST_SESSION_SECRET,
  });
  server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const first = await signIn();
  assert.equal(first.response.status, 200);
  adminCookie = cookieHeader(first.response).split(';')[0];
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

test('the storefront stays public while the studio needs a sign-in', async () => {
  const products = await call('GET', '/api/products');
  assert.equal(products.response.status, 200);
  assert.equal(products.data.products.length, 10);
  assert.ok(!JSON.stringify(products.data).includes(TEST_ADMIN_PASSWORD));

  const session = await call('GET', '/api/admin/session');
  assert.equal(session.response.status, 200);
  assert.equal(session.data.authenticated, false);

  const orders = await call('GET', '/api/admin/orders');
  assert.equal(orders.response.status, 401);
  assert.match(orders.data.error, /sign in/i);

  const create = await call('POST', '/api/admin/products', {
    body: {
      name: 'Locked Out Piece',
      category: 'Test',
      price: 1000,
      description: 'Should never be created without a studio session.',
      sizes: ['One Size'],
      image_url: '/images/instagram/profile.jpg',
    },
  });
  assert.equal(create.response.status, 401);

  const removed = await call('DELETE', '/api/admin/products/1');
  assert.equal(removed.response.status, 401);
  const stillThere = await call('GET', '/api/products/1');
  assert.equal(stillThere.response.status, 200);

  const fakeUpload = new FormData();
  fakeUpload.append('image', new Blob(['x'], { type: 'image/png' }), 'x.png');
  const upload = await call('POST', '/api/admin/upload', { body: fakeUpload });
  assert.equal(upload.response.status, 401);

  const crossSiteLogin = await call('POST', '/api/admin/login', {
    body: { id: TEST_ADMIN_ID, password: TEST_ADMIN_PASSWORD },
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(crossSiteLogin.response.status, 403);
});

test('admin login validates credentials and issues a signed HttpOnly session', async () => {
  const wrongId = await signIn({ body: { id: 'someone-else', password: TEST_ADMIN_PASSWORD }, headers: { 'X-Forwarded-For': '203.0.113.11' } });
  assert.equal(wrongId.response.status, 401);
  assert.equal(wrongId.response.headers.get('set-cookie'), null);
  assert.match(wrongId.data.error, /not correct/i);

  const wrongPassword = await signIn({ body: { id: TEST_ADMIN_ID, password: 'wrong-password' }, headers: { 'X-Forwarded-For': '203.0.113.12' } });
  assert.equal(wrongPassword.response.status, 401);

  const missing = await call('POST', '/api/admin/login', { body: { id: TEST_ADMIN_ID, password: '' }, headers: { 'X-Forwarded-For': '203.0.113.13' } });
  assert.equal(missing.response.status, 400);

  const secureLogin = await signIn({ headers: { 'X-Forwarded-Proto': 'https', 'X-Forwarded-For': '203.0.113.14' } });
  assert.equal(secureLogin.response.status, 200);
  assert.equal(secureLogin.data.authenticated, true);
  const setCookie = cookieHeader(secureLogin.response);
  assert.match(setCookie, /^alriyah_studio=[^;]+;/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  assert.match(setCookie, /Path=\//);
  assert.match(setCookie, /Max-Age=43200/);
  assert.match(setCookie, /Secure/);
  assert.ok(!JSON.stringify(secureLogin.data).includes(TEST_ADMIN_ID));
  assert.ok(!JSON.stringify(secureLogin.data).includes(TEST_ADMIN_PASSWORD));

  const browserCookie = setCookie.split(';')[0];
  const session = await call('GET', '/api/admin/session', { headers: { Cookie: browserCookie } });
  assert.equal(session.data.authenticated, true);

  const tampered = await call('GET', '/api/admin/orders', {
    headers: { Cookie: `${browserCookie.slice(0, -2)}xx` },
  });
  assert.equal(tampered.response.status, 401);

  const unsigned = Buffer.from(JSON.stringify({ sub: TEST_ADMIN_ID, exp: Date.now() + 100000 })).toString('base64url');
  const forged = await call('GET', '/api/admin/orders', { headers: { Cookie: `alriyah_studio=${unsigned}.not-a-signature` } });
  assert.equal(forged.response.status, 401);
});

test('admin login is throttled against password guessing', async () => {
  const ip = '203.0.113.55';
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const res = await signIn({ body: { id: TEST_ADMIN_ID, password: `guess-${attempt}` }, headers: { 'X-Forwarded-For': ip } });
    assert.equal(res.response.status, 401);
  }
  const blocked = await signIn({ headers: { 'X-Forwarded-For': ip } });
  assert.equal(blocked.response.status, 429);
  assert.ok(Number(blocked.response.headers.get('retry-after')) > 0);
});

test('studio login is refused when no credentials are configured', async () => {
  const isolated = createApp({
    db,
    uploadsDir,
    staticDir: path.join(tempDir, 'no-dist'),
    adminId: '',
    adminPassword: '',
    sessionSecret: '',
  });
  const isolatedServer = await new Promise((resolve) => {
    const instance = isolated.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const isolatedUrl = `http://127.0.0.1:${isolatedServer.address().port}`;
  try {
    const login = await fetch(`${isolatedUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'anything', password: 'anything' }),
    });
    assert.equal(login.status, 503);
    const orders = await fetch(`${isolatedUrl}/api/admin/orders`, { headers: { Cookie: adminCookie } });
    assert.equal(orders.status, 401);
  } finally {
    await new Promise((resolve) => isolatedServer.close(resolve));
  }
});

test('studio can sign out by clearing the session cookie', async () => {
  const login = await signIn({ headers: { 'X-Forwarded-For': '203.0.113.21' } });
  const cookie = cookieHeader(login.response).split(';')[0];
  const logout = await call('POST', '/api/admin/logout', { headers: { Cookie: cookie } });
  assert.equal(logout.response.status, 200);
  const cleared = cookieHeader(logout.response);
  assert.match(cleared, /^alriyah_studio=;/);
  assert.match(cleared, /Max-Age=0/);
  const session = await call('GET', '/api/admin/session');
  assert.equal(session.data.authenticated, false);
});

test('studio can create, update, validate and delete a product', async () => {
  const invalid = await callAdmin('POST', '/api/admin/products', {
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
  const created = await callAdmin('POST', '/api/admin/products', { body: payload });
  assert.equal(created.response.status, 201);
  const id = created.data.product.id;
  assert.deepEqual(created.data.product.sizes, ['One Size', 'Custom']);
  assert.match(created.data.product.slug, /^test-noor-stole/);

  const updated = await callAdmin('PUT', `/api/admin/products/${id}`, {
    body: { ...payload, name: 'Test Noor Stole Updated', price: 5200, sizes: ['One Size'] },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.product.name, 'Test Noor Stole Updated');
  assert.equal(updated.data.product.price, 5200);

  const badInstagram = await callAdmin('PUT', `/api/admin/products/${id}`, {
    body: { ...payload, instagram_url: 'javascript:alert(1)' },
  });
  assert.equal(badInstagram.response.status, 400);

  const removed = await callAdmin('DELETE', `/api/admin/products/${id}`);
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
  const uploaded = await callAdmin('POST', '/api/admin/upload', { body: form });
  assert.equal(uploaded.response.status, 201);
  assert.match(uploaded.data.url, /^\/uploads\/.+\.png$/);

  const served = await fetch(`${baseUrl}${uploaded.data.url}`);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');

  const rejectedForm = new FormData();
  rejectedForm.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'notes.txt');
  const rejected = await callAdmin('POST', '/api/admin/upload', { body: rejectedForm });
  assert.equal(rejected.response.status, 400);
});

test('uploads must contain real image bytes, not just an image content type', async () => {
  const fakeForm = new FormData();
  fakeForm.append('image', new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' }), 'fake.png');
  const fake = await callAdmin('POST', '/api/admin/upload', { body: fakeForm });
  assert.equal(fake.response.status, 400);
  assert.match(fake.data.error, /not a valid/i);
});

test('cross-site writes are rejected while same-origin writes and reads are allowed', async () => {
  const crossSiteOrder = await call('POST', '/api/orders', {
    body: { customer: { name: 'Ayesha Khan', city: 'Lahore' }, items: [] },
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(crossSiteOrder.response.status, 403);

  const crossSiteDelete = await callAdmin('DELETE', '/api/admin/products/1', {
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(crossSiteDelete.response.status, 403);
  const stillThere = await call('GET', '/api/products/1');
  assert.equal(stillThere.response.status, 200);

  const crossSiteFetch = await call('POST', '/api/orders', {
    body: {},
    headers: { Origin: baseUrl, 'Sec-Fetch-Site': 'cross-site' },
  });
  assert.equal(crossSiteFetch.response.status, 403);

  const sameOrigin = await call('POST', '/api/orders', {
    body: { customer: { name: 'Ayesha Khan', city: 'Lahore' }, items: [] },
    headers: { Origin: baseUrl },
  });
  assert.equal(sameOrigin.response.status, 400);

  const crossSiteRead = await call('GET', '/api/products', { headers: { Origin: 'https://evil.example' } });
  assert.equal(crossSiteRead.response.status, 200);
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

  const list = await callAdmin('GET', '/api/admin/orders');
  assert.equal(list.response.status, 200);
  assert.equal(list.response.headers.get('cache-control'), 'no-store');
  assert.ok(list.data.orders.some((entry) => entry.id === order.id));

  const patched = await callAdmin('PATCH', `/api/admin/orders/${order.id}`, {
    body: { status: 'shipped' },
  });
  assert.equal(patched.response.status, 200);
  assert.equal(patched.data.order.status, 'shipped');

  const badStatus = await callAdmin('PATCH', `/api/admin/orders/${order.id}`, {
    body: { status: 'lost-in-post' },
  });
  assert.equal(badStatus.response.status, 400);

  const removed = await callAdmin('DELETE', `/api/admin/orders/${order.id}`);
  assert.equal(removed.response.status, 200);
  const afterDelete = await callAdmin('GET', '/api/admin/orders');
  assert.equal(afterDelete.data.orders.some((entry) => entry.id === order.id), false);
});

test('sold-out pieces cannot be ordered and stock status is editable', async () => {
  const products = (await call('GET', '/api/products')).data.products;
  const kurta = products.find((product) => product.name === 'Raat Ajrak Kurta');
  const updated = await callAdmin('PUT', `/api/admin/products/${kurta.id}`, {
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

  await callAdmin('PUT', `/api/admin/products/${kurta.id}`, {
    body: { ...kurta, stock_status: 'made_to_order' },
  });
});

test('stock quantities drive availability, ordering limits and the public catalogue', async () => {
  const payload = {
    name: 'Test Stock Kaftan',
    category: 'Test',
    price: 7000,
    description: 'A stock-management fixture created by the automated test suite.',
    sizes: ['One Size'],
    image_url: '/images/instagram/highlight-05.jpg',
    stock_status: 'in_stock',
    stock_quantity: 2,
  };

  const anonymous = await call('PATCH', '/api/admin/products/1/stock', { body: { stock_quantity: 5 } });
  assert.equal(anonymous.response.status, 401);

  const created = await callAdmin('POST', '/api/admin/products', { body: payload });
  assert.equal(created.response.status, 201);
  const id = created.data.product.id;
  assert.equal(created.data.product.stock_quantity, 2);

  const badStatus = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: { stock_status: 'mostly-here' } });
  assert.equal(badStatus.response.status, 400);

  const badQuantity = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: { stock_quantity: -1 } });
  assert.equal(badQuantity.response.status, 400);
  const fractional = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: { stock_quantity: 1.5 } });
  assert.equal(fractional.response.status, 400);

  const emptyBody = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: {} });
  assert.equal(emptyBody.response.status, 400);

  const tooMany = await call('POST', '/api/orders', {
    body: {
      customer: { name: 'Ayesha Khan', city: 'Lahore' },
      items: [{ productId: id, size: 'One Size', quantity: 3 }],
    },
  });
  assert.equal(tooMany.response.status, 400);
  assert.match(tooMany.data.error, /only 2/i);

  const outOfStock = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: { stock_quantity: 0 } });
  assert.equal(outOfStock.response.status, 200);
  assert.equal(outOfStock.data.product.stock_quantity, 0);

  const publicPiece = await call('GET', `/api/products/${id}`);
  assert.equal(publicPiece.response.status, 200);
  assert.equal(publicPiece.data.product.stock_quantity, 0);

  const blocked = await call('POST', '/api/orders', {
    body: {
      customer: { name: 'Ayesha Khan', city: 'Lahore' },
      items: [{ productId: id, size: 'One Size', quantity: 1 }],
    },
  });
  assert.equal(blocked.response.status, 400);
  assert.match(blocked.data.error, /sold out/i);

  const restocked = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: { stock_quantity: 2 } });
  assert.equal(restocked.response.status, 200);

  const ordered = await call('POST', '/api/orders', {
    body: {
      customer: { name: 'Ayesha Khan', city: 'Lahore' },
      items: [{ productId: id, size: 'One Size', quantity: 2 }],
    },
  });
  assert.equal(ordered.response.status, 201);

  const untracked = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: { stock_quantity: null } });
  assert.equal(untracked.response.status, 200);
  assert.equal(untracked.data.product.stock_quantity, null);

  const markedSoldOut = await callAdmin('PATCH', `/api/admin/products/${id}/stock`, { body: { stock_status: 'sold_out' } });
  assert.equal(markedSoldOut.response.status, 200);
  assert.equal(markedSoldOut.data.product.stock_status, 'sold_out');

  const missing = await callAdmin('PATCH', '/api/admin/products/99999/stock', { body: { stock_quantity: 1 } });
  assert.equal(missing.response.status, 404);

  await callAdmin('DELETE', `/api/admin/orders/${ordered.data.order.id}`);
  const removed = await callAdmin('DELETE', `/api/admin/products/${id}`);
  assert.equal(removed.response.status, 200);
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

  const removed = await callAdmin('DELETE', `/api/admin/products/${piece.id}`);
  assert.equal(removed.response.status, 200);

  const orders = (await callAdmin('GET', '/api/admin/orders')).data.orders;
  const found = orders.find((entry) => entry.id === orderId);
  assert.ok(found);
  assert.equal(found.items[0].product_name, 'Surkh Ajrak Applique Kurta');
  assert.equal(found.items[0].product_id, null);
  await callAdmin('DELETE', `/api/admin/orders/${orderId}`);
});

test('responses carry security headers and order spam is rate limited', async () => {
  const health = await call('GET', '/api/health');
  assert.equal(health.response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.response.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(health.response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(health.response.headers.get('content-security-policy') || '', /default-src 'self'/);
  assert.equal(health.response.headers.get('x-robots-tag'), 'noindex, nofollow');

  const ip = '203.0.113.77';
  let lastStatus = 0;
  for (let attempt = 0; attempt < 31; attempt += 1) {
    const res = await call('POST', '/api/orders', {
      body: { customer: { name: 'Spam Bot', city: 'Nowhere' }, items: [] },
      headers: { 'X-Forwarded-For': ip },
    });
    lastStatus = res.response.status;
    if (attempt < 30) assert.equal(res.response.status, 400);
  }
  assert.equal(lastStatus, 429);
});
