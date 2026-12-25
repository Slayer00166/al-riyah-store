async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const options = { method, headers: { ...headers }, credentials: 'same-origin' };
  if (body !== undefined) {
    if (body instanceof FormData) {
      options.body = body;
    } else {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
  }
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('We could not reach the studio server. Please check your connection and try again.');
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  listProducts() {
    return request('/api/products');
  },
  createOrder(payload) {
    return request('/api/orders', { method: 'POST', body: payload });
  },
  studioSession() {
    return request('/api/admin/session');
  },
  studioLogin(id, password) {
    return request('/api/admin/login', { method: 'POST', body: { id, password } });
  },
  studioLogout() {
    return request('/api/admin/logout', { method: 'POST' });
  },
  listOrders() {
    return request('/api/admin/orders');
  },
  createProduct(payload) {
    return request('/api/admin/products', { method: 'POST', body: payload });
  },
  updateProduct(id, payload) {
    return request(`/api/admin/products/${id}`, { method: 'PUT', body: payload });
  },
  updateProductStock(id, payload) {
    return request(`/api/admin/products/${id}/stock`, { method: 'PATCH', body: payload });
  },
  deleteProduct(id) {
    return request(`/api/admin/products/${id}`, { method: 'DELETE' });
  },
  updateOrderStatus(id, status) {
    return request(`/api/admin/orders/${id}`, { method: 'PATCH', body: { status } });
  },
  deleteOrder(id) {
    return request(`/api/admin/orders/${id}`, { method: 'DELETE' });
  },
  uploadImage(file) {
    const form = new FormData();
    form.append('image', file);
    return request('/api/admin/upload', { method: 'POST', body: form });
  },
};
