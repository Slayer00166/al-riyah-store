import { useEffect, useState } from 'react';
import { ArrowUpRight, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { SITE, whatsappLink } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatPKR, isSoldOut, maxOrderable, stockNote } from '../lib/format.js';

export default function ProductModal({ product, onClose }) {
  const { addToCart } = useStore();
  const multiSize = product.sizes.length > 1;
  const [size, setSize] = useState(multiSize ? '' : product.sizes[0] || '');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');

  // Reset choices whenever a different piece is opened.
  useEffect(() => {
    setSize(product.sizes.length > 1 ? '' : product.sizes[0] || '');
    setQuantity(1);
    setError('');
  }, [product.id, product.sizes]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const soldOut = isSoldOut(product);
  const orderLimit = Math.max(1, maxOrderable(product));

  function handleAdd() {
    if (soldOut) return;
    if (multiSize && !size) {
      setError('Please choose a size first.');
      return;
    }
    addToCart(product, size, quantity, { openCart: true });
    onClose();
  }

  const askMessage = `Assalam-o-Alaikum ${SITE.brand}, I am interested in the "${product.name}"${
    size ? ` (size ${size})` : ''
  }. Could you share the price and availability?`;

  return (
    <div
      className="modal-layer"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="pmodal" role="dialog" aria-modal="true" aria-labelledby="pmodal-title" data-testid="product-modal">
        <button type="button" className="icon-btn pmodal__close" onClick={onClose} aria-label="Close piece details">
          <X size={19} />
        </button>

        <div className="pmodal__media">
          <img src={product.image_url} alt={product.name} />
          {product.badge && <span className="badge badge--solid">{product.badge}</span>}
        </div>

        <div className="pmodal__body">
          <p className="pmodal__cat">
            {product.category} ·{' '}
            <span className={`stock stock--${soldOut ? 'sold_out' : product.stock_status}`}>{stockNote(product)}</span>
          </p>
          <h2 id="pmodal-title">{product.name}</h2>

          <div className="pmodal__price-row">
            <span className="pmodal__price">{formatPKR(product.price)}</span>
            <span className="pmodal__price-note">Indicative price</span>
          </div>

          <p className="pmodal__desc">{product.description}</p>

          {product.fabric && (
            <div className="pmodal__meta">
              <span>Fabric &amp; finish</span>
              <strong>{product.fabric}</strong>
            </div>
          )}

          <div className="pmodal__option">
            <div className="pmodal__option-head">
              <span>Size / option</span>
              {multiSize && <em>Choose one</em>}
            </div>
            <div className="sizes" role="group" aria-label="Choose a size">
              {product.sizes.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`size-pill ${size === option ? 'is-active' : ''}`}
                  onClick={() => {
                    setSize(option);
                    setError('');
                  }}
                  aria-pressed={size === option}
                  data-testid={`size-${option}`}
                >
                  {option}
                </button>
              ))}
            </div>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="pmodal__buy">
            <div className="qty" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>
              <span data-testid="modal-qty">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(orderLimit, value + 1))}
                disabled={quantity >= orderLimit}
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>
            <button
              type="button"
              className="btn btn--primary pmodal__add"
              onClick={handleAdd}
              disabled={soldOut}
              data-testid="modal-add-to-cart"
            >
              <ShoppingBag size={17} />
              {soldOut ? 'Sold out' : 'Add to bag'}
            </button>
          </div>

          <div className="pmodal__links">
            <a className="text-link" href={whatsappLink(askMessage)} target="_blank" rel="noopener noreferrer">
              Ask about this piece on WhatsApp
              <ArrowUpRight size={15} />
            </a>
            {product.instagram_url && (
              <a className="text-link" href={product.instagram_url} target="_blank" rel="noopener noreferrer">
                See it on Instagram
                <ArrowUpRight size={15} />
              </a>
            )}
          </div>

          <p className="pmodal__fine">
            Indicative price. Final quote, fabric options and delivery are confirmed by our team on WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}
