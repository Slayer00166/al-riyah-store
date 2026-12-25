import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { SITE, whatsappLink } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { Rosette, WhatsAppGlyph } from './Glyphs.jsx';

const NAV_LINKS = [
  { label: 'Collection', href: '#collection' },
  { label: 'The Craft', href: '#craft' },
  { label: 'Lookbook', href: '#lookbook' },
  { label: 'Contact', href: '#contact' },
];

const MARQUEE_ITEMS = [
  'Worldwide shipping from Islamabad',
  'Hand-block Ajrak prints',
  'Natural dyes',
  'Made from Thar',
  'Styling help on WhatsApp',
];

export default function Header() {
  const { cartCount, setCartOpen, cartOpen } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = () => setMenuOpen(false);
    window.addEventListener('resize', close);
    return () => window.removeEventListener('resize', close);
  }, [menuOpen]);

  const marquee = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <header className="site-head">
      <div className="announce" aria-label="Al Riyah at a glance">
        <div className="announce__track">
          {marquee.map((item, index) => (
            <span className="announce__item" key={`${item}-${index}`} aria-hidden={index >= MARQUEE_ITEMS.length}>
              <i className="announce__dot" />
              {item}
            </span>
          ))}
        </div>
      </div>

      <div className="nav">
        <a className="brand" href="#top" aria-label="Al Riyah home">
          <Rosette size={38} className="brand__mark" />
          <span className="brand__text">
            <span className="brand__name">AL RIYAH</span>
            <span className="brand__sub">Islamabad · Est. in Thar</span>
          </span>
        </a>

        <nav className="nav__links" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="nav__link">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="nav__actions">
          <a
            className="nav__wa"
            href={whatsappLink('Assalam-o-Alaikum Al Riyah, I would like to ask about your collection.')}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppGlyph size={16} />
            <span>WhatsApp</span>
          </a>
          <button
            type="button"
            className="cart-btn"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag, ${cartCount} ${cartCount === 1 ? 'piece' : 'pieces'}`}
            aria-expanded={cartOpen}
            data-testid="cart-button"
          >
            <ShoppingBag size={19} />
            <span className="cart-btn__label">Bag</span>
            <span className="cart-btn__count" data-testid="cart-count">
              {cartCount}
            </span>
          </button>
          <button
            type="button"
            className="icon-btn nav__burger"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            data-testid="menu-toggle"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu" data-testid="mobile-menu">
          <nav aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
                {link.label}
              </a>
            ))}
            <a
              className="mobile-menu__link mobile-menu__link--wa"
              href={whatsappLink('Assalam-o-Alaikum Al Riyah, I would like to ask about your collection.')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
            >
              <WhatsAppGlyph size={17} />
              Message us on WhatsApp
            </a>
          </nav>
          <p className="mobile-menu__note">{SITE.location} · Worldwide shipping</p>
        </div>
      )}
    </header>
  );
}
