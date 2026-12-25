import { ArrowUpRight } from 'lucide-react';
import { LOOKBOOK, SITE } from '../data/site.js';
import { InstagramGlyph } from './Glyphs.jsx';

export default function Lookbook() {
  return (
    <section className="section lookbook" id="lookbook">
      <div className="wrap">
        <div className="section__head">
          <div>
            <p className="eyebrow">
              <InstagramGlyph size={14} />
              From the feed
            </p>
            <h2 className="section__title">
              Worn across the <em>world.</em>
            </h2>
          </div>
          <p className="section__lead">
            Real posts from @{SITE.instagramHandle} — client reviews, dispatch days and pieces styled from
            Islamabad to the USA, Canada, the UK, UAE and Australia.
          </p>
        </div>

        <div className="lookbook__grid">
          {LOOKBOOK.map((entry) => (
            <a
              key={entry.url}
              className="lb"
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${entry.title} — open on Instagram`}
            >
              <img src={entry.image} alt={entry.title} loading="lazy" />
              <span className="lb__shade" aria-hidden="true" />
              <span className="lb__tag">
                <InstagramGlyph size={13} />
                {entry.meta}
              </span>
              <span className="lb__caption">
                <span>{entry.title}</span>
                <ArrowUpRight size={17} />
              </span>
            </a>
          ))}
        </div>

        <div className="lookbook__foot">
          <p>New reels, client photographs and restocks go up on Instagram first.</p>
          <a className="btn btn--dark" href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
            <InstagramGlyph size={17} />
            See more on @{SITE.instagramHandle}
          </a>
        </div>
      </div>
    </section>
  );
}
