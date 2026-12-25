import { useEffect, useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { SITE, whatsappLink } from '../data/site.js';
import { WhatsAppGlyph } from './Glyphs.jsx';

const HIDDEN_KEY = 'alriyah_greeting_hidden';
const VISITED_KEY = 'alriyah_last_visit';
const ROTATE_MS = 8000;

function greetingFor(hour) {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export default function GreetingBar() {
  const [hidden, setHidden] = useState(() => readStorage(HIDDEN_KEY) === dayKey());
  const [returning] = useState(() => Boolean(readStorage(VISITED_KEY)));
  const [index, setIndex] = useState(0);

  const messages = useMemo(
    () => [
      `${greetingFor(new Date().getHours())} — ${returning ? 'welcome back to' : 'welcome to'} ${SITE.brand}.`,
      'Every piece is hand-block printed and naturally dyed in Thar.',
      'Questions about a piece? The studio replies on WhatsApp.',
    ],
    [returning],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(VISITED_KEY, dayKey());
    } catch {
      // Greeting still works when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    if (hidden || messages.length < 2) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % messages.length), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [hidden, messages.length]);

  function dismiss() {
    setHidden(true);
    try {
      window.localStorage.setItem(HIDDEN_KEY, dayKey());
    } catch {
      // Dismissal lasts for this page view only when storage is blocked.
    }
  }

  if (hidden) return null;

  return (
    <aside className="greet-bar" aria-label="Welcome message" data-testid="greeting-bar">
      <div className="wrap greet-bar__inner">
        <p className="greet-bar__msg" key={index} data-testid="greeting-message">
          <Sparkles size={13} aria-hidden="true" />
          <span>{messages[index]}</span>
          <a
            className="greet-bar__link"
            href={whatsappLink(`Assalam-o-Alaikum ${SITE.brand}, I would like some help with your collection.`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppGlyph size={13} />
            Chat with the studio
          </a>
        </p>
        <button
          type="button"
          className="greet-bar__close"
          onClick={dismiss}
          aria-label="Dismiss greeting"
          data-testid="greeting-dismiss"
        >
          <X size={14} />
        </button>
      </div>
    </aside>
  );
}
