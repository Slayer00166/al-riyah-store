import { Leaf, MapPin, Sparkles, Truck } from 'lucide-react';
import { AjrakDivider } from './Glyphs.jsx';

const ITEMS = [
  { icon: Sparkles, title: 'Hand-block printed', text: 'Carved blocks, stamped by hand' },
  { icon: Leaf, title: 'Natural dyes', text: 'Turmeric, indigo and earth tones' },
  { icon: MapPin, title: 'Made from Thar', text: 'Rooted in Sindh, finished in Islamabad' },
  { icon: Truck, title: 'Worldwide shipping', text: 'From Houston to the UK and beyond' },
];

export default function TrustStrip() {
  return (
    <section className="trust" aria-label="What makes Al Riyah different">
      <AjrakDivider className="trust__band" />
      <div className="wrap trust__grid">
        {ITEMS.map(({ icon: Icon, title, text }) => (
          <div className="trust__item" key={title}>
            <span className="trust__icon">
              <Icon size={19} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>
      <AjrakDivider className="trust__band trust__band--flip" />
    </section>
  );
}
