import { ArrowUpRight } from 'lucide-react';
import { CRAFT_PILLARS, HIGHLIGHTS, highlightUrl } from '../data/site.js';
import { InstagramGlyph, Rosette } from './Glyphs.jsx';

export default function CraftSection() {
  const processHighlight = HIGHLIGHTS.find((highlight) => highlight.label === 'Printing Process');

  return (
    <section className="craft" id="craft">
      <div className="craft__pattern" aria-hidden="true" />
      <div className="wrap craft__grid">
        <div className="craft__visual">
          <figure className="craft__main">
            <img
              src="/images/instagram/12-Dg8PkTfTz5n.jpg"
              alt="Close-up of hand-applique Ajrak motifs in crimson on charcoal karandi"
              loading="lazy"
            />
          </figure>
          <figure className="craft__inset">
            <img
              src="/images/instagram/07-DhGW2dgIaIY.jpg"
              alt="Folded charcoal, crimson and ivory Ajrak hand-block printed fabrics"
              loading="lazy"
            />
          </figure>
          <Rosette size={86} className="craft__mark" />
          <span className="craft__tag">Thar · Sindh · Pakistan</span>
        </div>

        <div className="craft__copy">
          <p className="eyebrow eyebrow--light">The Craft</p>
          <h2 className="section__title section__title--light">
            Slow-made, in the <em>old way.</em>
          </h2>
          <p className="craft__intro">
            Ajrak is not a print you rush. It is a rhythm of carved wood, dye baths and patient hands — the craft
            at the heart of Thar, and the reason every Al Riyah piece feels a little different from the next.
          </p>

          <ol className="craft__pillars">
            {CRAFT_PILLARS.map((pillar) => (
              <li key={pillar.number}>
                <span className="craft__num">{pillar.number}</span>
                <div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <blockquote className="craft__quote">
            <p>“We focus on the revival of our culture.”</p>
            <cite>— Al Riyah</cite>
          </blockquote>

          {processHighlight && (
            <a className="text-link text-link--light" href={highlightUrl(processHighlight.id)} target="_blank" rel="noopener noreferrer">
              <InstagramGlyph size={16} />
              Watch the printing process
              <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
