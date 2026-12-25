import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { SITE } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatDateTime, formatPKR, hasTrackedStock, isSoldOut, stockLabel } from '../lib/format.js';
import { Rosette } from '../components/Glyphs.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const ORDER_STATUS_LABELS = {
  new: 'New',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STUDIO_TABS = ['products', 'stock', 'orders', 'customers'];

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
  stock_quantity: '',
  instagram_url: '',
};

function initials(name) {
  return (
    String(name || '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}

export default function Admin() {
  const { studioReady, studioAuthed } = useStore();

  if (!studioReady) {
    return (
      <div className="adm adm-login">
        <header className="adm__top">
          <Link to="/" className="brand brand--adm">
            <Rosette size={36} className="brand__mark" />
            <span className="brand__text">
              <span className="brand__name">AL RIYAH</span>
              <span className="brand__sub">Studio</span>
            </span>
          </Link>
        </header>
        <main className="adm-login__main">
          <div className="adm-empty">
            <Loader2 size={24} className="spin" />
            <p>Checking your studio session...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!studioAuthed) return <AdminLogin />;

  return <Studio />;
}

function AdminLogin() {
  const { studioLogin, showToast } = useStore();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const idRef = useRef(null);

  useEffect(() => {
    idRef.current?.focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const cleanId = id.trim();
    if (!cleanId || !password) {
      setError('Please enter your admin ID and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await studioLogin(cleanId, password);
      showToast('Signed in to the studio');
    } catch (loginError) {
      setError(loginError.message || 'Could not sign in. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="adm adm-login">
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

      <main className="adm-login__main">
        <div className="adm-login__card" data-testid="admin-login-card">
          <p className="eyebrow">Studio access</p>
          <h1>
            Admin <em>sign in.</em>
          </h1>
          <p className="adm-login__lead">
            Sign in to open orders, customer details and the product studio. The storefront stays public for
            everyone else.
          </p>
          <form className="adm-login__form" onSubmit={handleSubmit} noValidate>
            <label className="field" htmlFor="studio-id">
              <span>Admin ID</span>
              <input
                ref={idRef}
                id="studio-id"
                type="text"
                value={id}
                onChange={(event) => {
                  setId(event.target.value);
                  if (error) setError('');
                }}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="Enter your admin ID"
                disabled={busy}
                data-testid="admin-login-id"
              />
            </label>
            <label className="field" htmlFor="studio-password">
              <span>Password</span>
              <div className="secret-field">
                <input
                  id="studio-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={busy}
                  data-testid="admin-login-password"
                />
                <button
                  type="button"
                  className="secret-field__toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            {error && (
              <p className="form-error" role="alert" data-testid="admin-login-error">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn--primary btn--block" disabled={busy} data-testid="admin-login-submit">
              {busy ? <Loader2 size={16} className="spin" /> : <Lock size={15} />}
              {busy ? 'Checking...' : 'Sign in to the studio'}
            </button>
          </form>
          <p className="adm-login__note">
            <Lock size={12} />
            Only the studio needs this login. Browsing and ordering stay open to everyone.
          </p>
        </div>
      </main>
    </div>
  );
}

function Studio() {
  const { products, productsLoading, productsError, refreshProducts, showToast, studioLogout, studioExpired } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const tab = STUDIO_TABS.includes(tabParam) ? tabParam : 'products';

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [search, setSearch] = useState('');

  const [formTarget, setFormTarget] = useState(null);
  const [deleteProductTarget, setDeleteProductTarget] = useState(null);
  const [deleteOrderTarget, setDeleteOrderTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [stockSavingId, setStockSavingId] = useState(null);

  const loadOrders = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setOrdersLoading(true);
    try {
      const data = await api.listOrders();
      setOrders(Array.isArray(data?.orders) ? data.orders : []);
      setOrdersError('');
    } catch (error) {
      if (error?.status === 401) {
        studioExpired();
        return;
      }
      setOrdersError(error.message || 'Could not load orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, [studioExpired]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  function selectTab(next) {
    setSearch('');
    setSearchParams(next === 'products' ? {} : { tab: next }, { replace: true });
    if (next === 'orders' || next === 'customers') loadOrders({ quiet: true });
  }

  function handleStudioError(error, fallback) {
    if (error?.status === 401) {
      studioExpired();
      showToast('Your studio session ended. Please sign in again.', 'error');
      return;
    }
    showToast(error.message || fallback, 'error');
  }

  async function handleSignOut() {
    try {
      await studioLogout();
      showToast('Signed out of the studio');
    } catch (error) {
      showToast(error.message || 'Could not sign out. Please try again.', 'error');
    }
  }

  async function confirmDeleteProduct() {
    if (!deleteProductTarget) return;
    setBusy(true);
    try {
      await api.deleteProduct(deleteProductTarget.id);
      await refreshProducts({ quiet: true });
      showToast(`${deleteProductTarget.name} removed from the collection`);
      setDeleteProductTarget(null);
    } catch (error) {
      handleStudioError(error, 'Could not delete the piece');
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
      handleStudioError(error, 'Could not delete the order');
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
      handleStudioError(error, 'Could not update the order status');
    }
  }

  async function handleStockUpdate(product, payload) {
    if (stockSavingId) return;
    setStockSavingId(product.id);
    try {
      const data = await api.updateProductStock(product.id, payload);
      await refreshProducts({ quiet: true });
      if (payload.stock_status && !('stock_quantity' in payload)) {
        showToast(`${product.name} marked ${stockLabel(payload.stock_status).toLowerCase()}`);
      } else if (payload.stock_quantity === null) {
        showToast(`${product.name} is no longer quantity-tracked`);
      } else {
        showToast(`${product.name}: ${payload.stock_quantity} on hand`);
      }
      return data.product;
    } catch (error) {
      handleStudioError(error, 'Could not update the stock');
      return null;
    } finally {
      setStockSavingId(null);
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

  const customers = useMemo(() => {
    const map = new Map();
    for (const order of orders) {
      const digits = (order.phone || '').replace(/[^\d+]/g, '');
      const key = digits
        ? `p:${digits}`
        : `n:${order.customer_name.toLowerCase()}|${order.city.toLowerCase()}`;
      let entry = map.get(key);
      if (!entry) {
        entry = {
          key,
          name: order.customer_name,
          phone: order.phone || '',
          city: order.city,
          country: order.country,
          orderCount: 0,
          total: 0,
          references: [],
          lastOrderAt: order.created_at,
          lastStatus: order.status,
        };
        map.set(key, entry);
      }
      entry.orderCount += 1;
      entry.references.push(order.reference);
      if (order.status !== 'cancelled') entry.total += order.subtotal;
    }
    return [...map.values()];
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) =>
      [customer.name, customer.phone, customer.city, customer.country, customer.references.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [customers, search]);

  const inStockCount = products.filter((product) => product.stock_status === 'in_stock' && !isSoldOut(product)).length;
  const trackedCount = products.filter((product) => hasTrackedStock(product)).length;
  const lowStockCount = products.filter(
    (product) =>
      product.stock_status === 'in_stock' &&
      hasTrackedStock(product) &&
      Number(product.stock_quantity) > 0 &&
      Number(product.stock_quantity) <= 3,
  ).length;
  const unitsOnHand = products.reduce(
    (sum, product) =>
      sum + (product.stock_status === 'in_stock' && hasTrackedStock(product) ? Number(product.stock_quantity) : 0),
    0,
  );
  const newOrders = orders.filter((order) => order.status === 'new').length;
  const searchPlaceholder =
    tab === 'products'
      ? 'Search pieces...'
      : tab === 'stock'
        ? 'Search stock by piece or category...'
        : tab === 'orders'
          ? 'Search orders, names, cities...'
          : 'Search customers, phones, cities...';
  const searchLabel =
    tab === 'products' ? 'Search pieces' : tab === 'stock' ? 'Search stock' : tab === 'orders' ? 'Search orders' : 'Search customers';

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
          <button type="button" className="btn btn--ghost btn--sm" onClick={handleSignOut} data-testid="admin-signout">
            <LogOut size={15} />
            Sign out
          </button>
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
              onClick={() => selectTab('products')}
              data-testid="admin-tab-products"
            >
              <Package size={17} />
              Pieces
              <span>{products.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stock'}
              className={`adm__tab ${tab === 'stock' ? 'is-active' : ''}`}
              onClick={() => selectTab('stock')}
              data-testid="admin-tab-stock"
            >
              <Boxes size={17} />
              Stock
              <span>{trackedCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'orders'}
              className={`adm__tab ${tab === 'orders' ? 'is-active' : ''}`}
              onClick={() => selectTab('orders')}
              data-testid="admin-tab-orders"
            >
              <ClipboardList size={17} />
              Orders
              <span>{orders.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'customers'}
              className={`adm__tab ${tab === 'customers' ? 'is-active' : ''}`}
              onClick={() => selectTab('customers')}
              data-testid="admin-tab-customers"
            >
              <Users size={17} />
              Customers
              <span>{customers.length}</span>
            </button>
          </div>

          <label className="adm__search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchLabel}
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
                      <span className={`adm-stock adm-stock--${isSoldOut(product) ? 'sold_out' : product.stock_status}`}>
                        {stockLabel(isSoldOut(product) ? 'sold_out' : product.stock_status)}
                      </span>
                      {product.stock_status === 'in_stock' &&
                        (hasTrackedStock(product) ? (
                          <small>{Number(product.stock_quantity)} on hand</small>
                        ) : (
                          <small>Quantity not tracked</small>
                        ))}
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

        {tab === 'stock' && (
          <section className="adm-panel" aria-label="Stock management">
            <div className="adm-stockbar">
              <div>
                <span>Units on hand</span>
                <strong data-testid="stock-total-units">{unitsOnHand}</strong>
              </div>
              <div>
                <span>Pieces with tracked stock</span>
                <strong>
                  {trackedCount} <small>/ {products.length}</small>
                </strong>
              </div>
              <div>
                <span>Low stock · 3 or fewer</span>
                <strong className={lowStockCount > 0 ? 'is-low' : ''} data-testid="stock-low-count">
                  {lowStockCount}
                </strong>
              </div>
            </div>

            {productsLoading && products.length === 0 && (
              <div className="adm-empty">
                <Loader2 size={24} className="spin" />
                <p>Loading your stock...</p>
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
                <Boxes size={26} />
                <h3>{products.length === 0 ? 'Nothing in stock yet.' : 'No pieces match that search.'}</h3>
                <p>
                  {products.length === 0
                    ? 'Add your first piece, then set how many units you have and its availability here.'
                    : 'Try a different piece name or category.'}
                </p>
              </div>
            )}

            {filteredProducts.length > 0 && (
              <div className="adm-list">
                <div className="adm-row adm-row--head adm-row--stock" aria-hidden="true">
                  <span>Piece</span>
                  <span>Availability</span>
                  <span>Units on hand</span>
                  <span>Actions</span>
                </div>
                {filteredProducts.map((product) => (
                  <StockRow
                    key={product.id}
                    product={product}
                    busy={stockSavingId === product.id}
                    onPatch={handleStockUpdate}
                    onDelete={setDeleteProductTarget}
                  />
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

        {tab === 'customers' && (
          <section className="adm-panel" aria-label="Customers">
            {ordersLoading && orders.length === 0 && (
              <div className="adm-empty">
                <Loader2 size={24} className="spin" />
                <p>Loading customers...</p>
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

            {!ordersLoading && !ordersError && filteredCustomers.length === 0 && (
              <div className="adm-empty">
                <Users size={26} />
                <h3>{customers.length === 0 ? 'No customers yet.' : 'No customers match that search.'}</h3>
                <p>
                  {customers.length === 0
                    ? 'Every order saved from the storefront adds its customer here with contact and order history.'
                    : 'Try a name, phone number, city or order reference.'}
                </p>
              </div>
            )}

            {filteredCustomers.length > 0 && (
              <div className="adm-list">
                <div className="adm-row adm-row--head adm-row--customers" aria-hidden="true">
                  <span>Customer</span>
                  <span>Phone</span>
                  <span>City</span>
                  <span>Orders</span>
                  <span>Total</span>
                </div>
                {filteredCustomers.map((customer) => (
                  <div className="adm-row adm-row--customers" key={customer.key} data-testid="customer-row">
                    <div className="adm-cust">
                      <span className="adm-cust__avatar" aria-hidden="true">
                        {initials(customer.name)}
                      </span>
                      <div>
                        <h3>{customer.name}</h3>
                        <p>
                          Last order {formatDateTime(customer.lastOrderAt)} ·{' '}
                          {ORDER_STATUS_LABELS[customer.lastStatus] || customer.lastStatus}
                        </p>
                      </div>
                    </div>
                    <div className="adm-cell" data-label="Phone">
                      {customer.phone ? (
                        <a href={`tel:${customer.phone.replace(/[^\d+]/g, '')}`}>{customer.phone}</a>
                      ) : (
                        <span className="adm-cell__muted">Not shared</span>
                      )}
                    </div>
                    <div className="adm-cell" data-label="City">
                      <strong>{customer.city}</strong>
                      <small>{customer.country}</small>
                    </div>
                    <div className="adm-cell" data-label="Orders">
                      <strong>{customer.orderCount}</strong>
                      <small>{customer.references.join(', ')}</small>
                    </div>
                    <div className="adm-cell" data-label="Total">
                      <strong>{formatPKR(customer.total)}</strong>
                      <small>Indicative</small>
                    </div>
                  </div>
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
          onExpired={studioExpired}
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

function StockRow({ product, busy, onPatch, onDelete }) {
  const tracked = hasTrackedStock(product);
  const quantity = tracked ? Number(product.stock_quantity) : null;
  const [value, setValue] = useState(tracked ? String(quantity) : '');

  useEffect(() => {
    setValue(hasTrackedStock(product) ? String(product.stock_quantity) : '');
  }, [product.id, product.stock_quantity]);

  function commit(next) {
    if (busy) return;
    if (next === null) {
      if (tracked) onPatch(product, { stock_quantity: null });
      return;
    }
    const num = Math.trunc(Number(next));
    if (!Number.isFinite(num) || num < 0 || num > 100000) return;
    if (tracked && num === quantity) return;
    onPatch(product, { stock_quantity: num });
  }

  function handleBlur() {
    const text = String(value).trim();
    if (text === '') {
      commit(null);
      return;
    }
    const num = Number(text);
    if (!Number.isInteger(num) || num < 0 || num > 100000) {
      setValue(tracked ? String(quantity) : '');
      return;
    }
    commit(num);
  }

  const showsSoldOut = product.stock_status === 'in_stock' && tracked && quantity === 0;

  return (
    <div className="adm-row adm-row--stock" data-testid={`stock-row-${product.id}`}>
      <div className="adm-piece">
        <img src={product.image_url} alt="" loading="lazy" />
        <div>
          <h3>{product.name}</h3>
          <p>
            {product.category} · {product.sizes.length > 1 ? `${product.sizes.length} sizes` : product.sizes[0]}
          </p>
          <p className="adm-piece__fabric">{formatPKR(product.price)} indicative</p>
        </div>
      </div>

      <div className="adm-cell" data-label="Availability">
        <label className={`adm-status adm-status--${product.stock_status}`}>
          <span className="sr-only">Availability for {product.name}</span>
          <select
            value={product.stock_status}
            onChange={(event) => onPatch(product, { stock_status: event.target.value })}
            disabled={busy}
            data-testid={`stock-status-${product.id}`}
          >
            <option value="in_stock">In stock</option>
            <option value="made_to_order">Made to order</option>
            <option value="sold_out">Sold out</option>
          </select>
        </label>
        {showsSoldOut && <small className="adm-warn">Shows as sold out on the site</small>}
      </div>

      <div className="adm-cell" data-label="Units on hand">
        <div className="adm-qty">
          <button
            type="button"
            onClick={() => commit((quantity ?? 0) - 1)}
            disabled={busy || (tracked && quantity <= 0)}
            aria-label={`Remove one unit of ${product.name}`}
            data-testid={`stock-minus-${product.id}`}
          >
            <Minus size={14} />
          </button>
          <input
            type="text"
            inputMode="numeric"
            value={value}
            placeholder="—"
            onChange={(event) => setValue(event.target.value.replace(/[^\d]/g, ''))}
            onBlur={handleBlur}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            disabled={busy}
            aria-label={`Units on hand for ${product.name}`}
            data-testid={`stock-qty-${product.id}`}
          />
          <button
            type="button"
            onClick={() => commit((quantity ?? 0) + 1)}
            disabled={busy || (quantity !== null && quantity >= 100000)}
            aria-label={`Add one unit of ${product.name}`}
            data-testid={`stock-plus-${product.id}`}
          >
            <Plus size={14} />
          </button>
        </div>
        <small>
          {!tracked
            ? 'Not tracked — add units'
            : quantity === 0
              ? 'No units left'
              : quantity <= 3
                ? 'Running low'
                : `${quantity} in stock`}
        </small>
      </div>

      <div className="adm-row__actions">
        <button
          type="button"
          className="icon-btn icon-btn--danger"
          onClick={() => onDelete(product)}
          aria-label={`Delete ${product.name}`}
          data-testid={`stock-delete-${product.id}`}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

function ProductFormModal({ product, categories, onClose, onSaved, onExpired }) {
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
          stock_quantity: hasTrackedStock(product) ? String(product.stock_quantity) : '',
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
    if (file.size > 4 * 1024 * 1024) {
      setError('That image is larger than 4 MB. Please choose a smaller file.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const data = await api.uploadImage(file);
      update('image_url', data.url);
    } catch (uploadError) {
      if (uploadError?.status === 401) {
        onExpired?.();
        return;
      }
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
    const stockText = String(values.stock_quantity).trim();
    if (stockText !== '' && (!Number.isInteger(Number(stockText)) || Number(stockText) < 0 || Number(stockText) > 100000)) {
      setError('Units on hand must be a whole number from 0 to 100,000, or left blank.');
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
      stock_quantity: stockText === '' ? null : Number(stockText),
      instagram_url: values.instagram_url,
    };
    try {
      const data = isEdit ? await api.updateProduct(product.id, payload) : await api.createProduct(payload);
      await onSaved?.(data.product, isEdit ? 'edit' : 'create');
    } catch (saveError) {
      if (saveError?.status === 401) {
        onExpired?.();
        return;
      }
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
                <span>Units on hand (optional)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={values.stock_quantity}
                  onChange={(event) => update('stock_quantity', event.target.value)}
                  placeholder="e.g. 6"
                  data-testid="product-stock-quantity"
                />
                <small>
                  Set how many you have ready to ship. At 0 the piece shows as sold out. Leave blank for made-to-order
                  pieces.
                </small>
              </label>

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
              <small className="pform__hint">JPG, PNG, WEBP, GIF or AVIF up to 4 MB.</small>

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
