import { useState } from 'react';
import { ArrowUpRight, MapPin, Send } from 'lucide-react';
import { CONCIERGE_INTERESTS, EXCLUSIVE, SITE, whatsappLink } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { AjrakDivider, InstagramGlyph, WhatsAppGlyph } from './Glyphs.jsx';

export default function Concierge() {
  const { showToast } = useStore();
  const [form, setForm] = useState({ name: '', city: '', interest: CONCIERGE_INTERESTS[0], message: '' });
  const [error, setError] = useState('');

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (error) setError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const city = form.city.trim();
    const message = form.message.trim();
    if (name.length < 2) {
      setError('Please tell us your name so we know who we are speaking with.');
      return;
    }
    if (city.length < 2) {
      setError('Please add your city so we can estimate delivery.');
      return;
    }
    const lines = [
      `Assalam-o-Alaikum ${SITE.brand},`,
      `I am ${name} from ${city}.`,
      `I am interested in: ${form.interest}.`,
    ];
    if (message) lines.push('', message);
    lines.push('', 'Please share the price, fabric options and delivery details. Thank you!');
    const url = whatsappLink(lines.join('\n'));
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast('Opening WhatsApp with your message ready to send');
  }

  return (
    <section className="section concierge" id="contact">
      <div className="wrap">
        <div className="concierge__panel">
          <div className="concierge__pattern" aria-hidden="true" />
          <div className="concierge__copy">
            <p className="eyebrow eyebrow--light">WhatsApp Concierge</p>
            <h2 className="section__title section__title--light">
              Tell us what you have <em>in mind.</em>
            </h2>
            <p className="concierge__lead">
              Saw a piece on our Instagram or a reel you cannot stop thinking about? Send us a picture of the
              article on WhatsApp for price and details — we will help you choose the fabric, size and finish.
            </p>
            <p className="concierge__atelier">
              Planning a wedding or a custom outfit? Our bespoke atelier{' '}
              <a className="text-link text-link--light" href={EXCLUSIVE.url} target="_blank" rel="noopener noreferrer">
                <InstagramGlyph size={13} />@{EXCLUSIVE.handle}
              </a>{' '}
              takes made-to-order formals and bridal requests.
            </p>
            <ul className="concierge__points">
              <li>
                <span>01</span>Share a photo, reel or screenshot of what you love
              </li>
              <li>
                <span>02</span>We confirm fabric, size, price and timeline with you
              </li>
              <li>
                <span>03</span>We hand-finish your piece and dispatch worldwide
              </li>
            </ul>
            <div className="concierge__direct">
              <a href={whatsappLink(`Assalam-o-Alaikum ${SITE.brand}, I would like to ask about an outfit.`)} target="_blank" rel="noopener noreferrer">
                <WhatsAppGlyph size={18} />
                <span>
                  <small>Message us directly</small>
                  {SITE.whatsappDisplay}
                </span>
                <ArrowUpRight size={17} />
              </a>
              <p>
                <MapPin size={14} />
                {SITE.location} · Shipping worldwide
              </p>
            </div>
          </div>

          <form className="concierge__form" onSubmit={handleSubmit} noValidate data-testid="concierge-form">
            <AjrakDivider className="concierge__form-band" />
            <h3>Start a conversation</h3>
            <p className="concierge__form-sub">We will open WhatsApp with your note already written.</p>

            <div className="field-row">
              <label className="field">
                <span>Your name</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(event) => update('name', event.target.value)}
                  placeholder="Ayesha Khan"
                  autoComplete="name"
                  data-testid="concierge-name"
                />
              </label>
              <label className="field">
                <span>City</span>
                <input
                  type="text"
                  value={form.city}
                  onChange={(event) => update('city', event.target.value)}
                  placeholder="Lahore"
                  autoComplete="address-level2"
                  data-testid="concierge-city"
                />
              </label>
            </div>

            <label className="field">
              <span>I am looking for</span>
              <select value={form.interest} onChange={(event) => update('interest', event.target.value)}>
                {CONCIERGE_INTERESTS.map((interest) => (
                  <option key={interest} value={interest}>
                    {interest}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Your message</span>
              <textarea
                rows="4"
                value={form.message}
                onChange={(event) => update('message', event.target.value)}
                placeholder="I loved the turmeric shawl from your Eid reel — do you have it in silk?"
                data-testid="concierge-message"
              />
            </label>

            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--block" data-testid="concierge-submit">
              <Send size={16} />
              Continue on WhatsApp
            </button>
            <p className="concierge__fine">
              Opens WhatsApp with your message ready to send. Nothing is submitted until you press send there.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
