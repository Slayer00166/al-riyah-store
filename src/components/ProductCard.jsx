import { Eye, Plus } from 'lucide-react';
import { formatPKR, stockLabel } from '../lib/format.js';

export default function ProductCard({ product, onOpen, onQuickAdd }) {
  const soldOut = product.stock_status === 'sold_out';
  const singleOption = product.sizes.length === 1;
  const actionLabel = soldOut ? 'Sold out' : singleOption ? 'Add to bag' : 'Select size';

  return (
    <article className={`pcard ${soldOut ? 'is-sold-out' : ''}`} data-testid={`product-card-${product.id}`}>
      <div className="pcard__media">
        <img src={product.image_url} alt={product.name} loading="lazy" />
        <div className="pcard__badges">
          {product.badge && <span className="badge">{product.badge}</span>}
          {product.stock_status === 'made_to_order' && <span className="badge badge--soft">Made to order</span>}
          {soldOut && <span className="badge badge--dark">Sold out</span>}
        </div>
        <button
          type="button"
          className="pcard__overlay"
          onClick={() => onOpen(product)}
          aria-label={`Quick view ${product.name}`}
        >
          <span>
            <Eye size={16} />
            Quick view
          </span>
        </button>
      </div>

      <div className="pcard__body">
        <div className="pcard__topline">
          <span className="pcard__cat">{product.category}</span>
          <span className={`stock stock--${product.stock_status}`}>{stockLabel(product.stock_status)}</span>
        </div>
        <h3 className="pcard__name">
          <button type="button" onClick={() => onOpen(product)}>
            {product.name}
          </button>
        </h3>
        <p className="pcard__fabric">{product.fabric}</p>
        <div className="pcard__foot">
          <div className="pcard__price-wrap">
            <span className="pcard__price">{formatPKR(product.price)}</span>
            <span className="pcard__price-note">Indicative</span>
          </div>
          <button
            type="button"
            className={`pcard__cta ${singleOption && !soldOut ? 'pcard__cta--solid' : ''}`}
            onClick={() => (singleOption ? onQuickAdd(product) : onOpen(product))}
            disabled={soldOut}
            data-testid={`quick-add-${product.id}`}
            aria-label={`${actionLabel}: ${product.name}`}
          >
            {singleOption && !soldOut && <Plus size={15} />}
            {actionLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
