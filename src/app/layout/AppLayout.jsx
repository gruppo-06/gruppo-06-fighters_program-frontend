import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import UserMenu from '../../components/UserMenu.jsx';
import './AppLayout.css';

/** Illustrazione di sfondo in cima a ogni pagina, come l'hero del sito pubblico. */
const BACKDROPS = {
  '': 'hero',
  negozio: 'apri-pacchetti',
  skin: 'apri-pacchetti',
  collezione: 'hero',
  mazzi: 'componi-il-tuo-mazzo',
  sfide: 'sfida-i-giocatori',
  amici: 'sfida-i-giocatori',
  scambi: 'scambia-carte',
  trofei: 'sblocca-trofei',
  pass: 'sblocca-trofei',
};

function backdropFor(pathname) {
  const section = pathname.split('/')[1] ?? '';
  const image = BACKDROPS[section];
  return image ? `/images/home/${image}.webp` : null;
}

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/negozio', label: 'Negozio' },
  { to: '/collezione', label: 'Collezione' },
  { to: '/mazzi', label: 'Mazzi' },
  { to: '/scambi', label: 'Scambi' },
  { to: '/sfide', label: 'Sfide' },
  { to: '/amici', label: 'Amici' },
  { to: '/trofei', label: 'Trofei' },
  { to: '/pass', label: 'Pass' },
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
          <Link className="site-logo" to="/">
            <img
              src="/images/logo.webp"
              alt="Fighters Program – Home del giocatore"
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
    </>
  );
}
