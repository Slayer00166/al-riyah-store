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
