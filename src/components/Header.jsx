import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Boxes,
  ChevronDown,
  ClipboardList,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { SITE, whatsappLink } from '../data/site.js';
import { useStore } from '../context/StoreContext.jsx';
import { Rosette, WhatsAppGlyph } from './Glyphs.jsx';

const NAV_LINKS = [
  { label: 'Collection', href: '#collection' },
  { label: 'The Craft', href: '#craft' },
  { label: 'Lookbook', href: '#lookbook' },
  { label: 'Exclusive', href: '#exclusive' },
  { label: 'Contact', href: '#contact' },
];

const MARQUEE_ITEMS = [
  'Worldwide shipping from Islamabad',
  'Hand-block Ajrak prints',
  'Natural dyes',
  'Made from Thar',
  'Styling help on WhatsApp',
];

export default function Header() {
  const { cartCount, setCartOpen, cartOpen, showToast, studioAuthed, studioLogin, studioLogout } = useStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const adminRef = useRef(null);
  const adminButtonRef = useRef(null);
  const idInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = () => setMenuOpen(false);
    window.addEventListener('resize', close);
    return () => window.removeEventListener('resize', close);
  }, [menuOpen]);

  useEffect(() => {
    if (!adminOpen) return undefined;
    const onPointerDown = (event) => {
      if (adminRef.current && !adminRef.current.contains(event.target)) setAdminOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setAdminOpen(false);
        adminButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [adminOpen]);

  useEffect(() => {
    if (!adminOpen || !studioAuthed) return;
    setLoginId('');
    setLoginPassword('');
    setLoginError('');
    setShowPassword(false);
  }, [adminOpen, studioAuthed]);

  function closeAdminMenu() {
    setAdminOpen(false);
  }

  async function handleAdminLogin(event) {
    event.preventDefault();
    if (loginBusy) return;
    const id = loginId.trim();
    if (!id || !loginPassword) {
      setLoginError('Enter your admin ID and password.');
      if (id) passwordInputRef.current?.focus();
      else idInputRef.current?.focus();
      return;
    }
    setLoginBusy(true);
    setLoginError('');
    try {
      await studioLogin(id, loginPassword);
      setLoginId('');
      setLoginPassword('');
      setShowPassword(false);
      setAdminOpen(false);
      showToast('Signed in to the studio');
      navigate('/admin?tab=orders');
    } catch (error) {
      setLoginError(error.message || 'Could not sign in. Please try again.');
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleAdminLogout() {
    try {
      await studioLogout();
      setAdminOpen(false);
      showToast('Signed out of the studio');
    } catch (error) {
      showToast(error.message || 'Could not sign out. Please try again.', 'error');
    }
  }

  const marquee = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <header className="site-head">
      <div className="announce" aria-label="Al Riyah at a glance">
        <div className="announce__track">
          {marquee.map((item, index) => (
            <span className="announce__item" key={`${item}-${index}`} aria-hidden={index >= MARQUEE_ITEMS.length}>
              <i className="announce__dot" />
              {item}
            </span>
          ))}
        </div>
      </div>

      <div className="nav">
        <a className="brand" href="#top" aria-label="Al Riyah home">
          <Rosette size={38} className="brand__mark" />
          <span className="brand__text">
            <span className="brand__name">AL RIYAH</span>
            <span className="brand__sub">Islamabad · Est. in Thar</span>
          </span>
        </a>

        <nav className="nav__links" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="nav__link">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="nav__actions">
          <div className="nav__admin" ref={adminRef}>
            <button
              type="button"
              ref={adminButtonRef}
              className={`nav__admin-btn ${studioAuthed ? 'is-authed' : ''}`}
              onClick={() => {
                setAdminOpen((open) => !open);
                setLoginError('');
              }}
              aria-haspopup="true"
              aria-expanded={adminOpen}
              aria-controls="admin-menu"
              data-testid="admin-menu-toggle"
            >
              {studioAuthed ? <ShieldCheck size={15} /> : <Lock size={14} />}
              <span>Admin</span>
              <ChevronDown size={14} />
            </button>

            {adminOpen && (
              <div className="admin-menu" id="admin-menu" data-testid="admin-menu">
                {studioAuthed ? (
                  <>
                    <p className="admin-menu__signed">
                      <ShieldCheck size={15} />
                      Studio signed in
                    </p>
                    <nav className="admin-menu__links" aria-label="Studio">
                      <Link className="admin-menu__link" to="/admin?tab=orders" onClick={closeAdminMenu}>
                        <ClipboardList size={16} />
                        <span>Orders &amp; customers</span>
                      </Link>
                      <Link className="admin-menu__link" to="/admin?tab=customers" onClick={closeAdminMenu}>
                        <Users size={16} />
                        <span>Customers</span>
                      </Link>
                      <Link className="admin-menu__link" to="/admin?tab=stock" onClick={closeAdminMenu}>
                        <Boxes size={16} />
                        <span>Stock &amp; availability</span>
                      </Link>
                      <Link className="admin-menu__link" to="/admin?tab=products" onClick={closeAdminMenu}>
                        <Package size={16} />
                        <span>Pieces in the studio</span>
                      </Link>
                      <button type="button" className="admin-menu__link admin-menu__link--out" onClick={handleAdminLogout}>
                        <LogOut size={16} />
                        <span>Sign out</span>
                      </button>
                    </nav>
                  </>
                ) : (
                  <>
                    <div className="admin-menu__head">
                      <span className="admin-menu__title">Admin sign in</span>
                      <span className="admin-menu__hint">For the Al Riyah studio only. Shoppers never need to sign in.</span>
                    </div>
                    <form className="admin-menu__form" onSubmit={handleAdminLogin} noValidate>
                      <label className="admin-menu__field" htmlFor="admin-id">
                        <span>Admin ID</span>
                        <input
                          ref={idInputRef}
                          id="admin-id"
                          type="text"
                          value={loginId}
                          onChange={(event) => {
                            setLoginId(event.target.value);
                            if (loginError) setLoginError('');
                          }}
                          autoComplete="username"
                          autoCapitalize="none"
                          spellCheck="false"
                          placeholder="Your admin ID"
                          disabled={loginBusy}
                          data-testid="admin-id-input"
                        />
                      </label>
                      <label className="admin-menu__field" htmlFor="admin-password">
                        <span>Password</span>
                        <div className="secret-field">
                          <input
                            ref={passwordInputRef}
                            id="admin-password"
                            type={showPassword ? 'text' : 'password'}
                            value={loginPassword}
                            onChange={(event) => {
                              setLoginPassword(event.target.value);
                              if (loginError) setLoginError('');
                            }}
                            autoComplete="current-password"
                            placeholder="Your password"
                            disabled={loginBusy}
                            data-testid="admin-password-input"
                          />
                          <button
                            type="button"
                            className="secret-field__toggle"
                            onClick={() => setShowPassword((visible) => !visible)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                            tabIndex={-1}
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </label>
                      {loginError && (
                        <p className="admin-menu__error" role="alert" data-testid="admin-login-error">
                          {loginError}
                        </p>
                      )}
                      <button
                        type="submit"
                        className="btn btn--primary btn--sm btn--block"
                        disabled={loginBusy}
                        data-testid="admin-login-submit"
                      >
                        {loginBusy ? <Loader2 size={15} className="spin" /> : <Lock size={14} />}
                        {loginBusy ? 'Checking...' : 'Sign in'}
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}
          </div>

          <a
            className="nav__wa"
            href={whatsappLink('Assalam-o-Alaikum Al Riyah, I would like to ask about your collection.')}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppGlyph size={16} />
            <span>WhatsApp</span>
          </a>
          <button
            type="button"
            className="cart-btn"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag, ${cartCount} ${cartCount === 1 ? 'piece' : 'pieces'}`}
            aria-expanded={cartOpen}
            data-testid="cart-button"
          >
            <ShoppingBag size={19} />
            <span className="cart-btn__label">Bag</span>
            <span className="cart-btn__count" data-testid="cart-count">
              {cartCount}
            </span>
          </button>
          <button
            type="button"
            className="icon-btn nav__burger"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            data-testid="menu-toggle"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu" data-testid="mobile-menu">
          <nav aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
                {link.label}
              </a>
            ))}
            <a
              className="mobile-menu__link mobile-menu__link--wa"
              href={whatsappLink('Assalam-o-Alaikum Al Riyah, I would like to ask about your collection.')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
            >
              <WhatsAppGlyph size={17} />
              Message us on WhatsApp
            </a>
            <Link to="/admin" className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
              <Lock size={16} />
              Admin studio
            </Link>
          </nav>
          <p className="mobile-menu__note">{SITE.location} · Worldwide shipping</p>
        </div>
      )}
    </header>
  );
}
