import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import UserMenu from '../../components/UserMenu.jsx';
import { backdropFor } from './backdrops.js';
import { logout } from '../../services/auth.js';
import './AppLayout.css';

const NAV_LINKS = [
  // end: "Home" è attiva solo su /app, non su tutte le pagine sotto /app
  { to: '/', label: 'Home', end: true },
  // The skins shop is the "Skin" section of /negozio (?sezione=skin): no separate entry
  { to: '/negozio', label: 'Negozio' },
  { to: '/collezione', label: 'Collezione' },
  { to: '/mazzi', label: 'Mazzi' },
  { to: '/scambi', label: 'Scambi' },
  { to: '/sfide', label: 'Sfide' },
  { to: '/amici', label: 'Amici' },
  { to: '/trofei', label: 'Trofei' },
  { to: '/pass', label: 'Pass' },
];

// Footer uguale a quello del sito pubblico (vedi index.html): stesse pagine e stessi gruppi
const FOOTER_GROUPS = [
  {
    id: 'footer-esplora',
    title: 'Esplora',
    modifier: 'site-footer__group--esplora',
    links: [
      { href: '/', label: 'Home' },
      { href: '/gioco.html', label: 'Il gioco' },
      { href: '/pagine-statiche/regolamento.html', label: 'Regolamento' },
      { href: '/fazioni.html', label: 'Fazioni' },
      { href: '/catalogo.html', label: 'Catalogo' },
      { href: '/news.html', label: 'News' },
      { href: '/pagine-statiche/faq.html', label: 'FAQ' },
    ],
  },
  {
    id: 'footer-info',
    title: 'Informazioni',
    links: [
      { href: '/pagine-statiche/glossario.html', label: 'Glossario' },
      { href: '/pagine-statiche/chi-siamo.html', label: 'Chi siamo' },
      { href: '/pagine-statiche/contatti.html', label: 'Contatti' },
      { href: '/pagine-statiche/privacy.html', label: 'Privacy' },
    ],
  },
];

/**
 * Layout comune dell'area giocatore (Figma: Navbar) + contenuto della rotta attiva.
 * Riusa gli stili .site-header / .site-nav del sito pubblico (src/styles/base.css):
 * NavLink imposta aria-current="page" sul link attivo, che accende l'indicatore.
 * Ogni rotta gestisce da sé il proprio .container e le spaziature verticali.
 */
export default function AppLayout() {
  const backdrop = backdropFor(useLocation().pathname);

  // Menu hamburger (sotto i 75rem): stesso comportamento di src/pages/site-nav.js
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);
  const headerRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!navOpen) return undefined;

    const onClickOutside = (event) => {
      if (!headerRef.current?.contains(event.target)) setNavOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setNavOpen(false);
        toggleRef.current?.focus();
      }
    };
    const desktop = window.matchMedia('(min-width: 75rem)');
    const onDesktop = (event) => event.matches && setNavOpen(false);

    document.addEventListener('click', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onDesktop);
    return () => {
      document.removeEventListener('click', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onDesktop);
    };
  }, [navOpen]);

  return (
    <>
      <header
        ref={headerRef}
        className={`site-header${navOpen ? ' site-header--nav-open' : ''}`}
        // Un clic su un link dell'header (anche Gioca) chiude il menu
        onClick={(event) => event.target.closest('a') && setNavOpen(false)}
      >
        <div className="site-header__inner">
          {/* Nell'area giocatore il logo porta alla sua home (/app); il sito pubblico è nel footer */}
          <Link className="site-logo" to="/">
            <img
              src="/images/logo.webp"
              alt="Fighters Program – Home area giocatore"
              width="144"
              height="48"
            />
          </Link>
          <button
            ref={toggleRef}
            className="site-nav-toggle"
            type="button"
            aria-expanded={navOpen}
            aria-controls="site-nav"
            aria-label="Menu"
            onClick={() => setNavOpen((open) => !open)}
          >
            <Icon name={navOpen ? 'close' : 'menu'} size={20} />
          </button>
          <nav id="site-nav" className="site-nav" aria-label="Area giocatore">
            <ul role="list">
              {NAV_LINKS.map(({ to, label, end }) => (
                <li key={to}>
                  <NavLink to={to} end={end}>
                    {label}
                  </NavLink>
                </li>
              ))}
              {/* Su mobile Esci non sta nell'header (UserMenu.css): va in fondo al menu */}
              <li className="site-nav__logout-item">
                <button
                  className="site-nav__logout"
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/accesso');
                  }}
                >
                  Esci
                </button>
              </li>
            </ul>
          </nav>
          <div className="site-header__actions">
            <Link className="button" to="/partita">
              <Icon name="play" size={14} />
              Gioca
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="app-main">
        {backdrop && (
          <div
            className="app-backdrop"
            style={{ backgroundImage: `url("${backdrop}")` }}
            aria-hidden="true"
          />
        )}
        <Outlet />
      </main>

      {/* Footer del sito pubblico: <a> normali, quelle pagine sono fuori dalla SPA */}
      <footer className="site-footer">
        <div className="container">
          <div className="site-footer__main">
            <div className="site-footer__brand">
              <a className="site-footer__logo" href="/">
                <img
                  src="/images/logo.webp"
                  alt="Fighters Program – Sito pubblico"
                  width="180"
                  height="60"
                />
              </a>
              <p className="site-footer__tagline">
                Il gioco di carte collezionabili 100% digitale: apri pacchetti, costruisci il mazzo
                e sfida giocatori da tutta Italia.
              </p>
            </div>
            {FOOTER_GROUPS.map(({ id, title, modifier, links }) => (
              <nav
                key={id}
                className={modifier ? `site-footer__group ${modifier}` : 'site-footer__group'}
                aria-labelledby={id}
              >
                <p id={id} className="site-footer__title">
                  {title}
                </p>
                <ul role="list">
                  {links.map(({ href, label }) => (
                    <li key={href}>
                      <a href={href}>{label}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="site-footer__bottom">
            <p>&copy; 2026 Fighters Program</p>
          </div>
        </div>
      </footer>
    </>
  );
}
