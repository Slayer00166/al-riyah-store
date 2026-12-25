import { useMemo, useState } from 'react';
import { RefreshCw, SearchX, Sparkles } from 'lucide-react';
import { CATEGORY_ORDER, SITE, whatsappLink } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from './ProductCard.jsx';
import ProductModal from './ProductModal.jsx';
import { WhatsAppGlyph } from './Glyphs.jsx';

export default function Collection() {
  const { products, productsLoading, productsError, refreshProducts, addToCart } = useStore();
  const [category, setCategory] = useState('All');
  const [activeProduct, setActiveProduct] = useState(null);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const product of products) {
      counts.set(product.category, (counts.get(product.category) || 0) + 1);
    }
    const ordered = CATEGORY_ORDER.filter((name) => counts.has(name));
    const extras = [...counts.keys()].filter((name) => !CATEGORY_ORDER.includes(name));
    return ['All', ...ordered, ...extras].map((name) => ({
      name,
      count: name === 'All' ? products.length : counts.get(name),
    }));
  }, [products]);

  const visible = useMemo(
    () => (category === 'All' ? products : products.filter((product) => product.category === category)),
    [products, category],
  );

  return (
    <section className="section collection" id="collection">
      <div className="wrap">
        <div className="section__head collection__head">
          <div>
            <p className="eyebrow">
              <Sparkles size={14} />
              The Collection
            </p>
            <h2 className="section__title">
              Pieces made to be <em>kept.</em>
            </h2>
          </div>
          <p className="section__lead">
            A small, considered edit of shawls, suits, sarees and kaftans — each one hand-block printed and
            finished by hand. Add to your bag, save your order, then finish the conversation on WhatsApp.
          </p>
        </div>

        {!productsLoading && !productsError && categories.length > 1 && (
          <div className="filters" role="tablist" aria-label="Filter the collection by category">
            {categories.map((entry) => (
              <button
                key={entry.name}
                type="button"
                role="tab"
                aria-selected={category === entry.name}
                className={`filter ${category === entry.name ? 'is-active' : ''}`}
                onClick={() => setCategory(entry.name)}
                data-testid={`filter-${entry.name}`}
              >
                {entry.name}
                <span>{entry.count}</span>
              </button>
            ))}
          </div>
        )}

        {productsLoading && (
          <div className="pgrid" aria-label="Loading the collection" aria-busy="true">
            {Array.from({ length: 8 }).map((_, index) => (
              <div className="pskeleton" key={index}>
                <div className="pskeleton__media shimmer" />
                <div className="pskeleton__line shimmer" />
                <div className="pskeleton__line pskeleton__line--short shimmer" />
                <div className="pskeleton__line pskeleton__line--tiny shimmer" />
              </div>
            ))}
          </div>
        )}

        {!productsLoading && productsError && (
          <div className="state-panel" role="alert">
            <SearchX size={26} />
            <h3>We could not load the collection</h3>
            <p>{productsError}</p>
            <button type="button" className="btn btn--primary" onClick={() => refreshProducts()}>
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        )}

        {!productsLoading && !productsError && visible.length === 0 && (
          <div className="state-panel">
            <SearchX size={26} />
            <h3>Nothing in this edit yet</h3>
            <p>New pieces are added regularly. Message us on WhatsApp and we will show you what is on the table.</p>
            <a
              className="btn btn--primary"
              href={whatsappLink(`Assalam-o-Alaikum ${SITE.brand}, I would like to see your latest pieces.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppGlyph size={16} />
              Ask on WhatsApp
            </a>
          </div>
        )}

        {!productsLoading && !productsError && visible.length > 0 && (
          <div className="pgrid">
            {visible.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpen={setActiveProduct}
                onQuickAdd={(item) => addToCart(item, item.sizes[0], 1)}
              />
            ))}
          </div>
        )}

        <p className="collection__note">
          <strong>A note on pricing.</strong> Prices shown here are indicative so you can build your bag. Because
          each piece is made and finished by hand, our team confirms the final quote, fabric and delivery with you
          on WhatsApp before anything is dispatched.
        </p>
      </div>

      {activeProduct && <ProductModal product={activeProduct} onClose={() => setActiveProduct(null)} />}
    </section>
  );
}
