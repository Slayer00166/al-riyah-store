import { ArrowRight, Sparkles } from 'lucide-react';
import { SITE, whatsappLink } from '../data/site.js';
import { WhatsAppGlyph } from './Glyphs.jsx';

export default function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__pattern" aria-hidden="true" />
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <p className="eyebrow hero__eyebrow">
            <Sparkles size={14} />
            {SITE.location} · Worldwide shipping
          </p>
          <h1 className="hero__title">
            The Ajrak,
            <em>reimagined.</em>
          </h1>
          <p className="hero__lead">
            Hand-block printed, naturally dyed and slow-made in Thar — clothing that carries our culture
            into every room you walk into, from Islamabad to the world.
          </p>
          <div className="hero__actions">
            <a className="btn btn--primary" href="#collection">
              Shop the collection
              <ArrowRight size={17} />
            </a>
            <a
              className="btn btn--outline"
              href={whatsappLink(
                `Assalam-o-Alaikum ${SITE.brand}, I would like help choosing a piece from your collection.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppGlyph size={17} />
              Order on WhatsApp
            </a>
          </div>

          <dl className="hero__stats">
            <div>
              <dt>Instagram community</dt>
              <dd>{SITE.stats.followers}</dd>
            </div>
            <div>
              <dt>Posts &amp; reels</dt>
              <dd>{SITE.stats.posts}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>Worldwide</dd>
            </div>
          </dl>
        </div>

        <div className="hero__art">
          <svg className="hero__rosette" viewBox="0 0 64 64" aria-hidden="true">
            <g stroke="currentColor" strokeWidth="0.9" fill="none">
              <circle cx="32" cy="32" r="22" />
              <circle cx="32" cy="32" r="15" />
              <circle cx="32" cy="32" r="8" />
              <path d="M32 3c5 8 5 14 0 21-5-7-5-13 0-21Zm0 58c-5-8-5-14 0-21 5 7 5 13 0 21ZM3 32c8-5 14-5 21 0-7 5-13 5-21 0Zm58 0c-8 5-14 5-21 0 7-5 13-5 21 0Z" />
              <path d="M11.5 11.5c9 1 15 5 17.5 13-8-2.5-14-5.5-17.5-13Zm41 41c-9-1-15-5-17.5-13 8 2.5 14 5.5 17.5 13Zm0-41c-1 9-5 15-13 17.5 2.5-8 5.5-14 13-17.5Zm-41 41c1-9 5-15 13-17.5-2.5 8-5.5 14-13 17.5Z" />
            </g>
          </svg>

          <figure className="hero__main">
            <img
              src="/images/instagram/02-Db9Y92IobcN-hero.jpg"
              alt="Woman wearing the Mehr Ajrak silk shawl, styled for an evening in the USA"
              fetchPriority="high"
            />
            <figcaption>
              <span className="hero__caption-kicker">Signature piece</span>
              <span className="hero__caption-title">Mehr Ajrak Silk Shawl</span>
              <span className="hero__caption-meta">Styled in the USA · Hand-block Ajrak</span>
            </figcaption>
          </figure>

          <div className="hero__stamp" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <defs>
                <path id="stamp-circle" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
              </defs>
              <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 3" />
              <text fontSize="9.4" letterSpacing="2.1" fill="currentColor" fontWeight="600">
                <textPath href="#stamp-circle" startOffset="0%">
                  HAND-BLOCK PRINTED · NATURAL DYES · MADE FROM THAR ·
                </textPath>
              </text>
              <g transform="translate(42 42) scale(0.56)" fill="none" stroke="currentColor" strokeWidth="2.4">
                <circle cx="32" cy="32" r="17" />
                <path d="M32 8c4 6 4 10 0 16-4-6-4-10 0-16Zm0 48c-4-6-4-10 0-16 4 6 4 10 0 16ZM8 32c6-4 10-4 16 0-6 4-10 4-16 0Zm48 0c-6 4-10 4-16 0 6-4 10-4 16 0Z" />
              </g>
            </svg>
          </div>

          <figure className="hero__side hero__side--top">
            <img src="/images/instagram/10-DhGTgr9oCOc.jpg" alt="Zari turmeric silk shawl with kamdani and gotta border" />
            <figcaption>Zari Turmeric Shawl</figcaption>
          </figure>
          <figure className="hero__side hero__side--bottom">
            <img src="/images/instagram/08-DhGVCz5onfA.jpg" alt="Noor black and gold silk kaftan with kamdani neckline" />
            <figcaption>Noor Silk Kaftan</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
