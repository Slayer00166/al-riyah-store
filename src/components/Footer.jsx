import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { EXCLUSIVE, SITE, whatsappLink } from '../data/site.js';
import { InstagramGlyph, Rosette, WhatsAppGlyph } from './Glyphs.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <a className="brand brand--footer" href="#top" aria-label="Al Riyah home">
            <Rosette size={40} className="brand__mark" />
            <span className="brand__text">
              <span className="brand__name">AL RIYAH</span>
              <span className="brand__sub">Hand-block Ajrak · Natural dyes</span>
            </span>
          </a>
          <p>
            Clothing that carries our culture forward — hand-block printed, naturally dyed and made slowly in
            Thar, shared with the world from Islamabad.
          </p>
          <div className="footer__social">
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Al Riyah on Instagram">
              <InstagramGlyph size={18} />
            </a>
            <a
              href={whatsappLink(`Assalam-o-Alaikum ${SITE.brand}, I would like to know more about your collection.`)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Al Riyah on WhatsApp"
            >
              <WhatsAppGlyph size={18} />
            </a>
          </div>
        </div>

        <div className="footer__col">
          <h4>Explore</h4>
          <a href="#collection">The Collection</a>
          <a href="#craft">The Craft</a>
          <a href="#lookbook">Lookbook</a>
          <a href="#exclusive">Exclusive &amp; bespoke</a>
          <a href="#instagram">@{SITE.instagramHandle}</a>
        </div>

        <div className="footer__col">
          <h4>Ordering</h4>
          <a href="#contact">WhatsApp concierge</a>
          <a href={whatsappLink(`Assalam-o-Alaikum ${SITE.brand}, I have a question about an order.`)} target="_blank" rel="noopener noreferrer">
            Track or ask about an order
          </a>
          <Link to="/admin">Studio</Link>
        </div>

        <div className="footer__col footer__col--contact">
          <h4>Visit &amp; contact</h4>
          <p>
            <MapPin size={14} />
            {SITE.location}
          </p>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">
            <WhatsAppGlyph size={14} />
            {SITE.whatsappDisplay}
          </a>
          <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
            <InstagramGlyph size={14} />
            @{SITE.instagramHandle}
            <ArrowUpRight size={13} />
          </a>
          <a href={EXCLUSIVE.url} target="_blank" rel="noopener noreferrer">
            <InstagramGlyph size={14} />
            @{EXCLUSIVE.handle}
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      <div className="wrap footer__bottom">
        <p>© {new Date().getFullYear()} Al Riyah. Made from Thar, shipped worldwide.</p>
        <p className="footer__disclaimer">
          Prices on this site are indicative. Every order is confirmed with you on WhatsApp before dispatch.
        </p>
      </div>
    </footer>
  );
}
