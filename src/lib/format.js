export function formatPKR(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 'PKR —';
  return `PKR ${Math.round(amount).toLocaleString('en-US')}`;
}

export const STOCK_LABELS = {
  in_stock: 'In stock',
  made_to_order: 'Made to order',
  sold_out: 'Sold out',
};

export function stockLabel(status) {
  return STOCK_LABELS[status] || 'In stock';
}

export function hasTrackedStock(product) {
  return Boolean(product) && product.stock_quantity !== null && product.stock_quantity !== undefined;
}

export function isSoldOut(product) {
  if (!product) return true;
  if (product.stock_status === 'sold_out') return true;
  return product.stock_status === 'in_stock' && hasTrackedStock(product) && Number(product.stock_quantity) <= 0;
}

export function stockNote(product) {
  if (!product) return '';
  if (isSoldOut(product)) return 'Sold out';
  if (product.stock_status === 'in_stock' && hasTrackedStock(product) && Number(product.stock_quantity) <= 3) {
    return `Only ${Number(product.stock_quantity)} left`;
  }
  return stockLabel(product.stock_status);
}

export function maxOrderable(product) {
  if (!product || product.stock_status !== 'in_stock' || !hasTrackedStock(product)) return 10;
  return Math.max(0, Math.min(10, Number(product.stock_quantity)));
}

export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function cartKey(productId, size) {
  return `${productId}::${size}`;
}
