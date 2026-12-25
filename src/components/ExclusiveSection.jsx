import { ArrowUpRight, MapPin } from 'lucide-react';
import { EXCLUSIVE, whatsappLink } from '../data/site.js';
import { InstagramGlyph, WhatsAppGlyph } from './Glyphs.jsx';

export default function ExclusiveSection() {
  return (
    <section className="section exclusive" id="exclusive">
      <div className="wrap">
        <div className="section__head">
          <div>
            <p className="eyebrow">
              <InstagramGlyph size={14} />
              Al Riyah Exclusive · bespoke
            </p>
            <h2 className="section__title">
              Made to your <em>imagination.</em>
            </h2>
          </div>
          <p className="section__lead">
            Our custom atelier on Instagram — formals, bridal and wedding outfits embellished by hand to order,
            from block-printed lawn to dabka, beadwork and sequin finish.
          </p>
        </div>

        <div className="exclusive__profile">
          <span className="exclusive__ring">
            <img
              src="/images/instagram-exclusive/profile.jpg"
              alt="Al Riyah Exclusive Instagram profile picture"
              loading="lazy"
            />
          </span>

          <div className="exclusive__info">
            <div className="exclusive__top">
              <span className="exclusive__handle">@{EXCLUSIVE.handle}</span>
              <span className="exclusive__cat">{EXCLUSIVE.category}</span>
            </div>
            <dl className="exclusive__stats">
              <div>
                <dd>{EXCLUSIVE.stats.posts}</dd>
                <dt>posts</dt>
              </div>
              <div>
                <dd>{EXCLUSIVE.stats.followers}</dd>
                <dt>followers</dt>
              </div>
              <div>
                <dd>{EXCLUSIVE.stats.following}</dd>
                <dt>following</dt>
              </div>
            </dl>
            <div className="exclusive__bio">
              {EXCLUSIVE.bio.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <p className="exclusive__loc">
              <MapPin size={13} />
              {EXCLUSIVE.location}
            </p>
          </div>

          <div className="exclusive__actions">
            <a className="btn btn--dark btn--sm" href={EXCLUSIVE.url} target="_blank" rel="noopener noreferrer">
              <InstagramGlyph size={16} />
              Follow @{EXCLUSIVE.handle}
            </a>
            <a
              className="btn btn--ghost btn--sm"
              href={whatsappLink(
                'Assalam-o-Alaikum Al Riyah Exclusive, I would like to place a custom order.',
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppGlyph size={16} />
              Start a custom order
            </a>
          </div>
        </div>

        <div className="exclusive__grid">
          {EXCLUSIVE.posts.map((post) => (
            <a
              key={post.url}
              className="ex"
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${post.title} — open on Instagram`}
            >
              <img src={post.image} alt={post.title} loading="lazy" />
              <span className="ex__shade" aria-hidden="true" />
              <span className="ex__tag">
                <InstagramGlyph size={11} />
                {post.meta}
              </span>
              <span className="ex__caption">
                <span>{post.title}</span>
                <ArrowUpRight size={15} />
              </span>
            </a>
          ))}
        </div>

        <div className="exclusive__foot">
          <p>One-of-one pieces, made to measure — send us your occasion, colours and timeline on WhatsApp.</p>
          <a className="btn btn--dark" href={EXCLUSIVE.url} target="_blank" rel="noopener noreferrer">
            <InstagramGlyph size={17} />
            See more on @{EXCLUSIVE.handle}
          </a>
        </div>
      </div>
    </section>
  );
}
