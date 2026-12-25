import { ArrowUpRight } from 'lucide-react';
import { HIGHLIGHTS, SITE, highlightUrl, whatsappLink } from '../data/site.js';
import { InstagramGlyph, WhatsAppGlyph } from './Glyphs.jsx';

export default function ProfileSection() {
  return (
    <section className="profile-section" id="instagram">
      <div className="wrap">
        <div className="profile-card">
          <div className="profile-card__head">
            <div className="profile-card__avatar">
              <div className="profile-card__ring">
                <img src="/images/instagram/profile.jpg" alt="Al Riyah Instagram profile picture" />
              </div>
              <span className="profile-card__handle-sm">@{SITE.instagramHandle}</span>
            </div>

            <div className="profile-card__info">
              <div className="profile-card__top">
                <span className="profile-card__handle">@{SITE.instagramHandle}</span>
                <span className="profile-card__cat">{SITE.category}</span>
              </div>

              <dl className="profile-card__stats">
                <div>
                  <dd>{SITE.stats.posts}</dd>
                  <dt>posts</dt>
                </div>
                <div>
                  <dd>{SITE.stats.followers}</dd>
                  <dt>followers</dt>
                </div>
                <div>
                  <dd>{SITE.stats.following}</dd>
                  <dt>following</dt>
                </div>
              </dl>

              <h2 className="profile-card__name">{SITE.brand}</h2>
              <div className="profile-card__bio">
                {SITE.bio.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <p className="profile-card__bio-meta">{SITE.location}</p>
              </div>

              <div className="profile-card__actions">
                <a className="btn btn--dark btn--sm" href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
                  <InstagramGlyph size={16} />
                  Follow on Instagram
                </a>
                <a
                  className="btn btn--ghost btn--sm"
                  href={whatsappLink('Assalam-o-Alaikum Al Riyah, I found you on Instagram and would like to know more.')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppGlyph size={16} />
                  Message on WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="profile-card__highlights" aria-label="Instagram highlights">
            {HIGHLIGHTS.map((highlight) => (
              <a
                key={highlight.id}
                className="highlight"
                href={highlightUrl(highlight.id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="highlight__ring">
                  <img src={highlight.image} alt="" loading="lazy" />
                </span>
                <span className="highlight__label">{highlight.label}</span>
              </a>
            ))}
          </div>

          <div className="profile-card__foot">
            <span>Live from our Instagram — client orders, dispatch days and the printing process.</span>
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
              View full profile
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
