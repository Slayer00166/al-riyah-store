import { SITE, whatsappLink } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { WhatsAppGlyph } from './Glyphs.jsx';

export default function WhatsAppFab() {
  const { cartOpen } = useStore();
  if (cartOpen) return null;
  return (
    <a
      className="wa-fab"
      href={whatsappLink(`Assalam-o-Alaikum ${SITE.brand}, I would like styling help from your collection.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Al Riyah on WhatsApp"
      data-testid="whatsapp-fab"
    >
      <span className="wa-fab__pulse" aria-hidden="true" />
      <WhatsAppGlyph size={25} />
      <span className="wa-fab__label">Chat with us</span>
    </a>
  );
}
