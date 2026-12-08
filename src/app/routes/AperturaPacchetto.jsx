/**
 * Carte trovate in un pacchetto (Figma: APERTURA PACCHETTO, 249:9562).
 * Il risultato arriva dallo state della navigazione: ricaricando non si paga di nuovo.
 */
import { useEffect, useRef } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import CardBack from '../../components/CardBack.jsx';
import FighterCard from '../../components/FighterCard.jsx';
import Tag from '../../components/Tag.jsx';
import { compensationMessage } from './packCompensation.js';
import './AperturaPacchetto.css';

const RARITIES = [
  { key: 'comune', one: 'comune', many: 'comuni' },
  { key: 'rara', one: 'rara', many: 'rare' },
  { key: 'epica', one: 'epica', many: 'epiche' },
  { key: 'leggendaria', one: 'leggendaria', many: 'leggendarie' },
];

// Il ventaglio del mockup è disegnato per 5 carte; con altre quantità si usa una griglia
const FAN_SIZE = 5;

/** Es. "3 comuni", "1 epica · nuova". */
function summarize(cards) {
  return RARITIES.flatMap(({ key, one, many }) => {
    const found = cards.filter((card) => card.rarity === key);
    if (!found.length) return [];
    const label = `${found.length} ${found.length === 1 ? one : many}`;
    const added = found.filter((card) => card.isNew).length;
    const news = added === 1 ? 'nuova' : 'nuove';
    return [{ key, label: added ? `${label} · ${news}` : label }];
  });
}

/** Inclinazione massima della carta sotto il mouse, in gradi. */
const MAX_TILT = 12;

/**
 * La carta sotto il mouse si inclina verso il puntatore e il riflesso lo segue.
 * Solo con il mouse (sul touch si scorre) e senza "riduci movimento".
 */
function tilt(event) {
  if (event.pointerType !== 'mouse') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width; // 0 → 1
  const y = (event.clientY - rect.top) / rect.height;
  card.style.setProperty('--tilt-x', `${((x - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
  card.style.setProperty('--tilt-y', `${((0.5 - y) * 2 * MAX_TILT).toFixed(2)}deg`);
  card.style.setProperty('--shine-x', `${(x * 100).toFixed(1)}%`);
  card.style.setProperty('--shine-y', `${(y * 100).toFixed(1)}%`);
}

function untilt(event) {
  const { style } = event.currentTarget;
  ['--tilt-x', '--tilt-y', '--shine-x', '--shine-y'].forEach((name) => style.removeProperty(name));
}

export default function AperturaPacchetto() {
  const opening = useLocation().state?.opening;

  if (!opening) return <Navigate to="/negozio" replace />;

  // La key azzera il focus a ogni nuova apertura
  return <Apertura key={opening.id} opening={opening} />;
}

function Apertura({ opening }) {
  const { pack, cards, compensationCredits } = opening;
  const compensation = compensationMessage(compensationCredits);
  const titleRef = useRef(null);
  const layout = cards.length === FAN_SIZE ? 'fan' : 'grid';

  useEffect(() => {
    window.scrollTo(0, 0);
    titleRef.current.focus({ preventScroll: true });
  }, []);

  return (
    <main
      className={`pack-opening ${pack.image ? 'has-intro' : ''}`.trim()}
      style={{ '--count': cards.length }}
    >
      <p className="eyebrow">{pack.name} · aperto</p>
      <h1 ref={titleRef} className="pack-opening__title" tabIndex={-1}>
        {cards.length} carte per te
      </h1>

      <div className="pack-opening__stage">
        {/* Il pacchetto si scuote ed esplode, poi escono le carte (solo decorazione) */}
        {pack.image && (
          <div className="pack-opening__intro" aria-hidden="true">
            <span className="pack-opening__flash" />
            <img className="pack-opening__pack" src={pack.image} alt="" />
          </div>
        )}

        <ul
          className={`pack-opening__cards pack-opening__cards--${layout}`}
          role="list"
          aria-label="Carte trovate"
        >
          {cards.map((card, index) => (
            <li
              key={index}
              className={`pack-opening__card pack-opening__card--${card.rarity}`}
              style={{ '--i': index }}
              onPointerMove={tilt}
              onPointerLeave={untilt}
            >
              <div className="pack-opening__tilt">
                {/* Esce coperta e si gira: dorso e fronte sono le due facce */}
                <div className="pack-opening__flip">
                  <div className="pack-opening__face pack-opening__face--back">
                    <CardBack />
                  </div>
                  <div className="pack-opening__face">
                    <FighterCard fighter={card} />
                  </div>
                </div>
                <span className="pack-opening__shine" aria-hidden="true" />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {compensation && <p className="pack-opening__compensation">{compensation}</p>}

      <ul className="pack-opening__summary" role="list" aria-label="Riepilogo rarità">
        {summarize(cards).map(({ key, label }) => (
          <li key={key}>
            <Tag tone={key}>{label}</Tag>
          </li>
        ))}
      </ul>

      <div className="pack-opening__actions">
        <Link className="button button--lg" to="/negozio">
          Apri un altro pacchetto
        </Link>
        <Link className="button button--secondary button--lg" to="/collezione">
          Vai alla collezione
        </Link>
      </div>
    </main>
  );
}
