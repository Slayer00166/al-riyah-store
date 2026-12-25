import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react';
import { SITE, whatsappLink } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatPKR, hasTrackedStock, isSoldOut, stockNote } from '../lib/format.js';
import { WhatsAppGlyph } from './Glyphs.jsx';

const EMPTY_FORM = { name: '', phone: '', city: '', country: 'Pakistan', note: '' };

function buildOrderMessage(order) {
  const lines = [
    `Assalam-o-Alaikum ${SITE.brand},`,
    "I'd like to confirm this order from your website.",
    '',
    `Order reference: ${order.reference}`,
    `Name: ${order.customer_name}`,
  ];
  if (order.phone) lines.push(`Phone: ${order.phone}`);
  lines.push(`City: ${order.city}, ${order.country}`);
  if (order.note) lines.push(`Note: ${order.note}`);
  lines.push('', 'Items:');
  order.items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.product_name} (Size: ${item.size}) x ${item.quantity} — ${formatPKR(item.unit_price * item.quantity)}`,
    );
  });
  lines.push('', `Subtotal: ${formatPKR(order.subtotal)}`);
  lines.push('Prices are indicative as shown on the site — please confirm the final quote and delivery.');
  return lines.join('\n');
}

function buildBagMessage(items, subtotal) {
  const lines = [`Assalam-o-Alaikum ${SITE.brand},`, "I'd like to order these pieces from your website:", ''];
  items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.product.name} (Size: ${item.size}) x ${item.quantity} — ${formatPKR(item.lineTotal)}`,
    );
  });
  lines.push('', `Subtotal: ${formatPKR(subtotal)}`, 'Please confirm price, fabric and delivery. Thank you!');
  return lines.join('\n');
}

export default function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartItems,
    cartCount,
    cartSubtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
    productsLoading,
    showToast,
  } = useStore();

  const [step, setStep] = useState('bag');
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [waUrl, setWaUrl] = useState('');

  const fallbackUrl = useMemo(() => whatsappLink(buildBagMessage(cartItems, cartSubtotal)), [cartItems, cartSubtotal]);

  useEffect(() => {
    if (!cartOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape' && !submitting) setCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [cartOpen, submitting, setCartOpen]);

  useEffect(() => {
    if (cartOpen) {
      setError('');
      return;
    }
    const timer = window.setTimeout(() => {
      setStep('bag');
      setPlacedOrder(null);
      setWaUrl('');
      setSubmitting(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [cartOpen]);

  if (!cartOpen) return null;

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (error) setError('');
  }

  async function handlePlaceOrder(event) {
    event.preventDefault();
    const name = form.name.trim();
    const city = form.city.trim();
    const country = form.country.trim() || 'Pakistan';
    const phone = form.phone.trim();
    const note = form.note.trim();
    if (name.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (city.length < 2) {
      setError('Please enter your city.');
      return;
    }
    if (country.length < 2) {
      setError('Please enter your country.');
      return;
    }
    if (phone && !/^[+\d][\d\s\-()]{6,23}$/.test(phone)) {
      setError('Please enter a valid phone number, or leave it blank.');
      return;
    }
    if (cartItems.length === 0) {
      setError('Your bag is empty.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const data = await api.createOrder({
        customer: { name, phone, city, country, note },
        items: cartItems.map((item) => ({
          productId: item.product.id,
          size: item.size,
          quantity: item.quantity,
        })),
      });
      const order = data.order;
      const url = whatsappLink(buildOrderMessage(order));
      setPlacedOrder(order);
      setWaUrl(url);
      setStep('success');
      setForm(EMPTY_FORM);
      clearCart();
      showToast(`Order ${order.reference} saved — finish on WhatsApp`);
    } catch (requestError) {
      setError(requestError.message || 'We could not save your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="drawer-layer"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) setCartOpen(false);
      }}
      data-testid="cart-drawer"
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Shopping bag">
        <header className="drawer__head">
          {step === 'details' && (
            <button type="button" className="icon-btn drawer__back" onClick={() => setStep('bag')} disabled={submitting} aria-label="Back to bag">
              <ArrowLeft size={19} />
            </button>
          )}
          <div>
            <p className="eyebrow drawer__eyebrow">
              {step === 'bag' && 'Your bag'}
              {step === 'details' && 'Delivery details'}
              {step === 'success' && 'Order saved'}
            </p>
            <h2>
              {step === 'bag' && `${cartCount} ${cartCount === 1 ? 'piece' : 'pieces'} selected`}
              {step === 'details' && 'Where is it going?'}
              {step === 'success' && 'One last step'}
            </h2>
          </div>
          <button type="button" className="icon-btn drawer__close" onClick={() => setCartOpen(false)} disabled={submitting} aria-label="Close bag" data-testid="cart-close">
            <X size={19} />
          </button>
        </header>

        {step === 'bag' && (
          <>
            <div className="drawer__body">
              {cartItems.length === 0 ? (
                <div className="drawer__empty">
                  <span className="drawer__empty-icon">
                    <ShoppingBag size={26} />
                  </span>
                  <h3>Your bag is waiting.</h3>
                  <p>
                    {productsLoading
                      ? 'Gathering the collection...'
                      : 'Explore the collection and add a piece — we will keep it here while you browse.'}
                  </p>
                  <a className="btn btn--primary" href="#collection" onClick={() => setCartOpen(false)}>
                    Explore the collection
                    <ArrowRight size={16} />
                  </a>
                </div>
              ) : (
                <ul className="cart-list">
                  {cartItems.map((item) => (
                    <li className="cart-item" key={item.key} data-testid={`cart-item-${item.product.id}`}>
                      <div className="cart-item__media">
                        <img src={item.product.image_url} alt={item.product.name} />
                      </div>
                      <div className="cart-item__info">
                        <span className="cart-item__cat">{item.product.category}</span>
                        <h3>{item.product.name}</h3>
                        <p className="cart-item__meta">
                          Size: <strong>{item.size}</strong> · {formatPKR(item.product.price)} each
                        </p>
                        <p
                          className={`cart-item__stock stock--${
                            isSoldOut(item.product) ? 'sold_out' : item.product.stock_status
                          }`}
                        >
                          {stockNote(item.product)}
                        </p>
                        <div className="cart-item__row">
                          <div className="qty qty--sm" aria-label={`Quantity for ${item.product.name}`}>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.product.id, item.size, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              aria-label={`Decrease quantity of ${item.product.name}`}
                              data-testid={`cart-minus-${item.product.id}`}
                            >
                              <Minus size={14} />
                            </button>
                            <span data-testid={`cart-qty-${item.product.id}`}>{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.product.id, item.size, item.quantity + 1)}
                              disabled={
                                item.quantity >=
                                Math.min(
                                  20,
                                  item.product.stock_status === 'in_stock' && hasTrackedStock(item.product)
                                    ? Math.max(item.quantity, Number(item.product.stock_quantity))
                                    : 20,
                                )
                              }
                              aria-label={`Increase quantity of ${item.product.name}`}
                              data-testid={`cart-plus-${item.product.id}`}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <strong className="cart-item__total">{formatPKR(item.lineTotal)}</strong>
                          <button
                            type="button"
                            className="cart-item__remove"
                            onClick={() => removeFromCart(item.product.id, item.size)}
                            aria-label={`Remove ${item.product.name} from bag`}
                            data-testid={`cart-remove-${item.product.id}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cartItems.length > 0 && (
              <footer className="drawer__foot">
                <div className="drawer__total">
                  <span>Indicative subtotal</span>
                  <strong data-testid="cart-subtotal">{formatPKR(cartSubtotal)}</strong>
                </div>
                <p className="drawer__fine">
                  The final quote, fabric and delivery are confirmed on WhatsApp before dispatch.
                </p>
                <button type="button" className="btn btn--primary btn--block" onClick={() => setStep('details')} data-testid="cart-continue">
                  Continue to order
                  <ArrowRight size={17} />
                </button>
                <button type="button" className="drawer__link" onClick={() => setCartOpen(false)}>
                  Keep browsing
                </button>
              </footer>
            )}
          </>
        )}

        {step === 'details' && (
          <form className="drawer__form" onSubmit={handlePlaceOrder} noValidate data-testid="checkout-form">
            <div className="drawer__body">
              <div className="order-peek">
                {cartItems.map((item) => (
                  <span key={item.key}>
                    {item.product.name} · {item.size} × {item.quantity}
                  </span>
                ))}
              </div>

              <label className="field">
                <span>Full name *</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  placeholder="Ayesha Khan"
                  autoComplete="name"
                  data-testid="checkout-name"
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span>City *</span>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(event) => updateField('city', event.target.value)}
                    placeholder="Lahore"
                    autoComplete="address-level2"
                    data-testid="checkout-city"
                  />
                </label>
                <label className="field">
                  <span>Country *</span>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(event) => updateField('country', event.target.value)}
                    placeholder="Pakistan"
                    autoComplete="country-name"
                    data-testid="checkout-country"
                  />
                </label>
              </div>

              <label className="field">
                <span>Phone / WhatsApp (optional)</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) => updateField('phone', event.target.value)}
                  placeholder="+92 300 0000000"
                  autoComplete="tel"
                  data-testid="checkout-phone"
                />
              </label>

              <label className="field">
                <span>Note for the studio (optional)</span>
                <textarea
                  rows="3"
                  value={form.note}
                  onChange={(event) => updateField('note', event.target.value)}
                  placeholder="Gift note, preferred colour, a question about sizing..."
                  maxLength={600}
                  data-testid="checkout-note"
                />
              </label>

              {error && (
                <div className="form-error" role="alert" data-testid="checkout-error">
                  <span>{error}</span>
                  <a href={fallbackUrl} target="_blank" rel="noopener noreferrer">
                    Send your bag on WhatsApp instead
                  </a>
                </div>
              )}

              <p className="drawer__privacy">
                <ShieldCheck size={15} />
                Your order is saved securely with our studio. No payment is taken online — prices, shipping and
                payment are agreed with you on WhatsApp.
              </p>
            </div>

            <footer className="drawer__foot">
              <div className="drawer__total">
                <span>
                  Indicative subtotal · {cartCount} {cartCount === 1 ? 'piece' : 'pieces'}
                </span>
                <strong>{formatPKR(cartSubtotal)}</strong>
              </div>
              <button type="submit" className="btn btn--primary btn--block" disabled={submitting} data-testid="checkout-submit">
                {submitting ? <Loader2 size={17} className="spin" /> : <WhatsAppGlyph size={17} />}
                {submitting ? 'Saving your order...' : 'Place order & continue on WhatsApp'}
              </button>
              <button type="button" className="drawer__link" onClick={() => setStep('bag')} disabled={submitting}>
                Back to bag
              </button>
            </footer>
          </form>
        )}

        {step === 'success' && placedOrder && (
          <>
            <div className="drawer__body">
              <div className="order-success">
                <span className="order-success__icon">
                  <Check size={26} />
                </span>
                <h3>Your order is saved.</h3>
                <p>
                  Send it to our team on WhatsApp to confirm the fabric, final quote and delivery. We reply during
                  studio hours, Pakistan time.
                </p>
                <span className="order-success__ref">
                  Reference <strong data-testid="order-reference">{placedOrder.reference}</strong>
                </span>

                <div className="order-summary">
                  <h4>Order summary</h4>
                  <ul>
                    {placedOrder.items.map((item) => (
                      <li key={item.id}>
                        <span>
                          {item.product_name}
                          <small>
                            {item.size} × {item.quantity}
                          </small>
                        </span>
                        <strong>{formatPKR(item.unit_price * item.quantity)}</strong>
                      </li>
                    ))}
                  </ul>
                  <div className="order-summary__total">
                    <span>Indicative subtotal</span>
                    <strong>{formatPKR(placedOrder.subtotal)}</strong>
                  </div>
                  <p className="order-summary__to">
                    {placedOrder.customer_name} · {placedOrder.city}, {placedOrder.country}
                  </p>
                </div>
              </div>
            </div>
            <footer className="drawer__foot">
              <a className="btn btn--wa btn--block" href={waUrl} target="_blank" rel="noopener noreferrer" data-testid="checkout-whatsapp">
                <WhatsAppGlyph size={18} />
                Send order on WhatsApp
              </a>
              <button type="button" className="drawer__link" onClick={() => setCartOpen(false)}>
                Continue browsing
              </button>
              <p className="drawer__fine drawer__fine--center">
                WhatsApp not opening? Message {SITE.whatsappDisplay} with reference {placedOrder.reference}.
              </p>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
