import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Image as ImageIcon,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SITE } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatDateTime, formatPKR, stockLabel } from '../lib/format.js';
import { Rosette } from '../components/Glyphs.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const ORDER_STATUS_LABELS = {
  new: 'New',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const EMPTY_PRODUCT = {
  name: '',
  category: '',
  price: '',
  description: '',
  fabric: '',
  sizes: 'One Size',
  badge: '',
  image_url: '',
  stock_status: 'in_stock',
  instagram_url: '',
};

export default function Admin() {
  const { products, productsLoading, productsError, refreshProducts, showToast } = useStore();

  const [tab, setTab] = useState('products');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [search, setSearch] = useState('');

  const [formTarget, setFormTarget] = useState(null);
  const [deleteProductTarget, setDeleteProductTarget] = useState(null);
  const [deleteOrderTarget, setDeleteOrderTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setOrdersLoading(true);
    try {
      const data = await api.listOrders();
      setOrders(Array.isArray(data?.orders) ? data.orders : []);
      setOrdersError('');
    } catch (error) {
      setOrdersError(error.message || 'Could not load orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function confirmDeleteProduct() {
    if (!deleteProductTarget) return;
    setBusy(true);
    try {
      await api.deleteProduct(deleteProductTarget.id);
      await refreshProducts({ quiet: true });
      showToast(`${deleteProductTarget.name} removed from the collection`);
      setDeleteProductTarget(null);
    } catch (error) {
      showToast(error.message || 'Could not delete the piece', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteOrder() {
    if (!deleteOrderTarget) return;
    setBusy(true);
    try {
      await api.deleteOrder(deleteOrderTarget.id);
      setOrders((current) => current.filter((order) => order.id !== deleteOrderTarget.id));
      showToast(`Order ${deleteOrderTarget.reference} deleted`);
      setDeleteOrderTarget(null);
    } catch (error) {
      showToast(error.message || 'Could not delete the order', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(order, status) {
    try {
      const data = await api.updateOrderStatus(order.id, status);
      setOrders((current) => current.map((entry) => (entry.id === order.id ? data.order : entry)));
      showToast(`${order.reference} marked ${ORDER_STATUS_LABELS[data.order.status] || data.order.status}`);
    } catch (error) {
      showToast(error.message || 'Could not update the order status', 'error');
    }
  }

  const categories = useMemo(() => {
    const found = new Set(['Shawls', 'Suits & Sets', 'Sarees', 'Kaftans', 'Fabrics']);
    products.forEach((product) => found.add(product.category));
    return [...found];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [product.name, product.category, product.fabric, product.badge].join(' ').toLowerCase().includes(query),
    );
  }, [products, search]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      [order.reference, order.customer_name, order.city, order.country, order.phone]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [orders, search]);

  const inStockCount = products.filter((product) => product.stock_status === 'in_stock').length;
  const newOrders = orders.filter((order) => order.status === 'new').length;

  return (
    <div className="adm">
      <header className="adm__top">
        <Link to="/" className="brand brand--adm">
          <Rosette size={36} className="brand__mark" />
          <span className="brand__text">
            <span className="brand__name">AL RIYAH</span>
            <span className="brand__sub">Studio</span>
          </span>
        </Link>
        <div className="adm__top-actions">
          <Link to="/" className="btn btn--ghost btn--sm">
            <ArrowLeft size={15} />
            Storefront
          </Link>
        </div>
      </header>

      <main className="adm__main">
        <div className="adm__intro">
          <div>
            <p className="eyebrow">Studio</p>
            <h1>
              The collection. <em>Here is the studio today.</em>
            </h1>
          </div>
          <button type="button" className="btn btn--primary" onClick={() => setFormTarget({ mode: 'create' })} data-testid="admin-add-product">
            <Plus size={17} />
            Add a piece
          </button>
        </div>

        <div className="adm__stats">
          <div className="adm-stat">
            <span className="adm-stat__icon adm-stat__icon--maroon">
              <Package size={19} />
            </span>
            <div>
              <span className="adm-stat__label">Pieces in the collection</span>
              <strong data-testid="stat-products">{products.length}</strong>
            </div>
          </div>
          <div className="adm-stat">
            <span className="adm-stat__icon adm-stat__icon--sage">
              <Check size={19} />
            </span>
            <div>
              <span className="adm-stat__label">In stock right now</span>
              <strong>{inStockCount}</strong>
            </div>
          </div>
          <div className="adm-stat">
            <span className="adm-stat__icon adm-stat__icon--indigo">
              <ClipboardList size={19} />
            </span>
            <div>
              <span className="adm-stat__label">Orders received</span>
              <strong data-testid="stat-orders">{orders.length}</strong>
            </div>
          </div>
          <div className="adm-stat">
            <span className="adm-stat__icon adm-stat__icon--saffron">
              <ClipboardList size={19} />
            </span>
            <div>
              <span className="adm-stat__label">New orders to confirm</span>
              <strong data-testid="stat-new-orders">{newOrders}</strong>
            </div>
          </div>
        </div>

        <div className="adm__tabs-row">
          <div className="adm__tabs" role="tablist" aria-label="Studio sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'products'}
              className={`adm__tab ${tab === 'products' ? 'is-active' : ''}`}
              onClick={() => {
                setTab('products');
                setSearch('');
              }}
              data-testid="admin-tab-products"
            >
              <Package size={17} />
              Pieces
              <span>{products.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'orders'}
              className={`adm__tab ${tab === 'orders' ? 'is-active' : ''}`}
              onClick={() => {
                setTab('orders');
                setSearch('');
                loadOrders({ quiet: true });
              }}
              data-testid="admin-tab-orders"
            >
              <ClipboardList size={17} />
              Orders
              <span>{orders.length}</span>
            </button>
          </div>

          <label className="adm__search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tab === 'products' ? 'Search pieces...' : 'Search orders, names, cities...'}
              aria-label={tab === 'products' ? 'Search pieces' : 'Search orders'}
              data-testid="admin-search"
            />
          </label>
        </div>

        {tab === 'products' && (
          <section className="adm-panel" aria-label="Pieces in the collection">
            {productsLoading && products.length === 0 && (
              <div className="adm-empty">
                <Loader2 size={24} className="spin" />
                <p>Loading your pieces...</p>
              </div>
            )}

            {!productsLoading && productsError && (
              <div className="adm-empty">
                <p>{productsError}</p>
                <button type="button" className="btn btn--primary btn--sm" onClick={() => refreshProducts()}>
                  Try again
                </button>
              </div>
            )}

            {!productsLoading && !productsError && filteredProducts.length === 0 && (
              <div className="adm-empty">
                <Package size={26} />
                <h3>{products.length === 0 ? 'Your collection is empty.' : 'No pieces match that search.'}</h3>
                <p>
                  {products.length === 0
                    ? 'Add your first piece and it will appear on the storefront straight away.'
                    : 'Try a different name, category or fabric.'}
                </p>
                {products.length === 0 && (
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => setFormTarget({ mode: 'create' })}>
                    <Plus size={16} />
                    Add a piece
                  </button>
                )}
              </div>
            )}

            {filteredProducts.length > 0 && (
              <div className="adm-list">
                <div className="adm-row adm-row--head" aria-hidden="true">
                  <span>Piece</span>
                  <span>Price</span>
                  <span>Availability</span>
                  <span>Actions</span>
                </div>
                {filteredProducts.map((product) => (
                  <div className="adm-row" key={product.id} data-testid={`product-row-${product.id}`}>
                    <div className="adm-piece">
                      <img src={product.image_url} alt="" loading="lazy" />
                      <div>
                        <h3>
                          {product.name}
                          {product.badge && <em className="adm-chip">{product.badge}</em>}
                        </h3>
                        <p>
                          {product.category} · {product.sizes.length > 1 ? `${product.sizes.length} sizes` : product.sizes[0]}
                        </p>
                        <p className="adm-piece__fabric">{product.fabric}</p>
                      </div>
                    </div>
                    <div className="adm-cell" data-label="Price">
                      <strong>{formatPKR(product.price)}</strong>
                      <small>Indicative</small>
                    </div>
                    <div className="adm-cell" data-label="Availability">
                      <span className={`adm-stock adm-stock--${product.stock_status}`}>{stockLabel(product.stock_status)}</span>
                      {!product.image_url?.startsWith('/images/instagram/') && !product.image_url?.startsWith('/uploads/') && (
                        <small className="adm-warn">External image</small>
                      )}
                    </div>
                    <div className="adm-row__actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setFormTarget({ mode: 'edit', product })}
                        data-testid={`product-edit-${product.id}`}
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        onClick={() => setDeleteProductTarget(product)}
                        aria-label={`Delete ${product.name}`}
                        data-testid={`product-delete-${product.id}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'orders' && (
          <section className="adm-panel" aria-label="Orders received">
            {ordersLoading && orders.length === 0 && (
              <div className="adm-empty">
                <Loader2 size={24} className="spin" />
                <p>Loading orders...</p>
              </div>
            )}

            {!ordersLoading && ordersError && (
              <div className="adm-empty">
                <p>{ordersError}</p>
                <button type="button" className="btn btn--primary btn--sm" onClick={() => loadOrders()}>
                  Try again
                </button>
              </div>
            )}

            {!ordersLoading && !ordersError && filteredOrders.length === 0 && (
              <div className="adm-empty">
                <ClipboardList size={26} />
                <h3>{orders.length === 0 ? 'No orders yet.' : 'No orders match that search.'}</h3>
                <p>
                  {orders.length === 0
                    ? 'When a customer saves an order from the storefront and confirms on WhatsApp, it will appear here.'
                    : 'Try a reference, customer name or city.'}
                </p>
              </div>
            )}

            {filteredOrders.length > 0 && (
              <div className="adm-orders">
                {filteredOrders.map((order) => (
                  <article className="adm-order" key={order.id} data-testid={`order-row-${order.id}`}>
                    <header className="adm-order__head">
                      <div>
                        <span className="adm-order__ref">{order.reference}</span>
                        <span className="adm-order__date">{formatDateTime(order.created_at)}</span>
                      </div>
                      <div className="adm-order__controls">
                        <label className={`adm-status adm-status--${order.status}`}>
                          <span className="sr-only">Order status</span>
                          <select
                            value={order.status}
                            onChange={(event) => handleStatusChange(order, event.target.value)}
                            data-testid={`order-status-${order.id}`}
                          >
                            {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => setDeleteOrderTarget(order)}
                          aria-label={`Delete order ${order.reference}`}
                          data-testid={`order-delete-${order.id}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </header>

                    <div className="adm-order__body">
                      <div className="adm-order__customer">
                        <h4>Customer</h4>
                        <strong>{order.customer_name}</strong>
                        <p>
                          {order.city}, {order.country}
                        </p>
                        {order.phone && <p>{order.phone}</p>}
                        {order.note && (
                          <p className="adm-order__note">
                            <span>Note</span>
                            {order.note}
                          </p>
                        )}
                      </div>
                      <div className="adm-order__items">
                        <h4>Pieces</h4>
                        <ul>
                          {order.items.map((item) => (
                            <li key={item.id}>
                              <span className="adm-order__item-name">
                                {item.product_name}
                                <small>
                                  Size {item.size} · {formatPKR(item.unit_price)} each
                                  {item.product_id === null && ' · piece since removed'}
                                </small>
                              </span>
                              <span className="adm-order__qty">× {item.quantity}</span>
                              <strong>{formatPKR(item.unit_price * item.quantity)}</strong>
                            </li>
                          ))}
                        </ul>
                        <div className="adm-order__total">
                          <span>Indicative subtotal</span>
                          <strong>{formatPKR(order.subtotal)}</strong>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {formTarget && (
        <ProductFormModal
          product={formTarget.mode === 'edit' ? formTarget.product : null}
          categories={categories}
          onClose={() => setFormTarget(null)}
          onSaved={async (saved, mode) => {
            await refreshProducts({ quiet: true });
            setFormTarget(null);
            showToast(mode === 'create' ? `${saved.name} added to the collection` : `${saved.name} updated`);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteProductTarget)}
        title={deleteProductTarget ? `Delete “${deleteProductTarget.name}”?` : ''}
        body="It will disappear from the storefront right away. Past orders keep their item details."
        confirmLabel="Delete piece"
        busy={busy}
        onConfirm={confirmDeleteProduct}
        onCancel={() => !busy && setDeleteProductTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteOrderTarget)}
        title={deleteOrderTarget ? `Delete order ${deleteOrderTarget.reference}?` : ''}
        body="This removes the order and its items from the studio permanently."
        confirmLabel="Delete order"
        busy={busy}
        onConfirm={confirmDeleteOrder}
        onCancel={() => !busy && setDeleteOrderTarget(null)}
      />
    </div>
  );
}

function ProductFormModal({ product, categories, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const [values, setValues] = useState(() =>
    product
      ? {
          name: product.name,
          category: product.category,
          price: String(product.price),
          description: product.description,
          fabric: product.fabric || '',
          sizes: product.sizes.join(', '),
          badge: product.badge || '',
          image_url: product.image_url,
          stock_status: product.stock_status || 'in_stock',
          instagram_url: product.instagram_url || '',
        }
      : { ...EMPTY_PRODUCT },
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const nameRef = useRef(null);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !saving && !uploading) onClose();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    nameRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, saving, uploading]);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    if (error) setError('');
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('That image is larger than 6 MB. Please choose a smaller file.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const data = await api.uploadImage(file);
      update('image_url', data.url);
    } catch (uploadError) {
      setError(uploadError.message || 'Upload failed. Please try another image.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const priceText = String(values.price).trim();
    if (!priceText || !Number.isFinite(Number(priceText))) {
      setError('Please enter a price as a whole number (for example 18900).');
      return;
    }
    if (!values.image_url.trim()) {
      setError('Please add an image — upload a file or paste an image URL.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name: values.name,
      category: values.category,
      price: Number(priceText),
      description: values.description,
      fabric: values.fabric,
      sizes: values.sizes,
      badge: values.badge,
      image_url: values.image_url,
      stock_status: values.stock_status,
      instagram_url: values.instagram_url,
    };
    try {
      const data = isEdit ? await api.updateProduct(product.id, payload) : await api.createProduct(payload);
      await onSaved?.(data.product, isEdit ? 'edit' : 'create');
    } catch (saveError) {
      setError(saveError.message || 'Could not save the piece. Please try again.');
      setSaving(false);
    }
  }

  const busy = saving || uploading;
  const isDataImage = values.image_url.startsWith('data:');

  return (
    <div
      className="modal-layer modal-layer--top"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="pform" role="dialog" aria-modal="true" aria-labelledby="pform-title" data-testid="product-form">
        <header className="pform__head">
          <div>
            <p className="eyebrow">{isEdit ? 'Edit piece' : 'New piece'}</p>
            <h2 id="pform-title">{isEdit ? product.name : 'Add to the collection'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} disabled={busy} aria-label="Close form">
            <X size={19} />
          </button>
        </header>

        <form className="pform__body" onSubmit={handleSubmit} noValidate>
          <div className="pform__grid">
            <div className="pform__fields">
              <label className="field">
                <span>Piece name *</span>
                <input
                  ref={nameRef}
                  type="text"
                  value={values.name}
                  onChange={(event) => update('name', event.target.value)}
                  placeholder="Mehr Ajrak Silk Shawl"
                  data-testid="product-name"
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span>Category *</span>
                  <input
                    type="text"
                    list="alriyah-categories"
                    value={values.category}
                    onChange={(event) => update('category', event.target.value)}
                    placeholder="Shawls"
                    data-testid="product-category"
                  />
                  <datalist id="alriyah-categories">
                    {categories.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </label>
                <label className="field">
                  <span>Indicative price (PKR) *</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={values.price}
                    onChange={(event) => update('price', event.target.value)}
                    placeholder="18900"
                    data-testid="product-price"
                  />
                </label>
              </div>

              <label className="field">
                <span>Description *</span>
                <textarea
                  rows="4"
                  value={values.description}
                  onChange={(event) => update('description', event.target.value)}
                  placeholder="Tell the story of this piece — the print, the fabric, how it is finished..."
                  data-testid="product-description"
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span>Fabric &amp; finish</span>
                  <input
                    type="text"
                    value={values.fabric}
                    onChange={(event) => update('fabric', event.target.value)}
                    placeholder="Ajrak silk, natural dyes, gotta finish"
                    data-testid="product-fabric"
                  />
                </label>
                <label className="field">
                  <span>Badge</span>
                  <input
                    type="text"
                    value={values.badge}
                    onChange={(event) => update('badge', event.target.value)}
                    placeholder="Signature, Bestseller, New..."
                    data-testid="product-badge"
                  />
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>Sizes or options *</span>
                  <input
                    type="text"
                    value={values.sizes}
                    onChange={(event) => update('sizes', event.target.value)}
                    placeholder="One Size — or XS, S, M, L, XL"
                    data-testid="product-sizes"
                  />
                  <small>Separate options with commas. Use “One Size” for shawls and sarees.</small>
                </label>
                <label className="field">
                  <span>Availability *</span>
                  <select
                    value={values.stock_status}
                    onChange={(event) => update('stock_status', event.target.value)}
                    data-testid="product-stock"
                  >
                    <option value="in_stock">In stock</option>
                    <option value="made_to_order">Made to order</option>
                    <option value="sold_out">Sold out</option>
                  </select>
                </label>
              </div>

              <label className="field">
                <span>Instagram post or reel URL (optional)</span>
                <input
                  type="url"
                  value={values.instagram_url}
                  onChange={(event) => update('instagram_url', event.target.value)}
                  placeholder="https://www.instagram.com/reel/..."
                  data-testid="product-instagram"
                />
              </label>
            </div>

            <div className="pform__image">
              <span className="pform__label">Piece image *</span>
              <div className="pform__preview">
                {values.image_url && !isDataImage ? (
                  <img src={values.image_url} alt="Piece preview" />
                ) : (
                  <span className="pform__placeholder">
                    <ImageIcon size={26} />
                    No image yet
                  </span>
                )}
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={handleUpload}
                className="sr-only"
                id="product-image-file"
                data-testid="product-image-file"
              />
              <button
                type="button"
                className="btn btn--ghost btn--sm btn--block"
                onClick={() => fileRef.current?.click()}
                disabled={uploading || saving}
                data-testid="product-upload-button"
              >
                {uploading ? <Loader2 size={15} className="spin" /> : <Upload size={15} />}
                {uploading ? 'Uploading...' : 'Upload an image'}
              </button>
              <small className="pform__hint">JPG, PNG, WEBP, GIF or AVIF up to 6 MB.</small>

              <label className="field">
                <span>Or paste an image URL *</span>
                <input
                  type="text"
                  value={isDataImage ? '' : values.image_url}
                  onChange={(event) => update('image_url', event.target.value)}
                  placeholder="/images/instagram/02-Db9Y92IobcN-hero.jpg"
                  data-testid="product-image-url"
                />
              </label>
              <small className="pform__hint">
                Use a site path like <code>/images/instagram/...</code>, an uploaded file, or a full https link.
              </small>
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert" data-testid="product-form-error">
              {error}
            </p>
          )}

          <footer className="pform__foot">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy} data-testid="product-cancel">
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={busy} data-testid="product-save">
              {saving ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add piece to collection'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
