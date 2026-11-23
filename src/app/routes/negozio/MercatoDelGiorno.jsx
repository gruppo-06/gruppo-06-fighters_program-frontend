/** Mercato del giorno (anteprima): carte singole a prezzo alto, uguali per tutti, cambiano a mezzanotte. */
import { useEffect, useState } from 'react';
import FighterCard from '../../../components/FighterCard.jsx';
import Price from '../../../components/Price.jsx';
import { marketOffers, msUntilMidnight } from '../../../data/previewShop.js';
import { api } from '../../../services/api.js';
import { toFighter } from '../../../services/cards.js';
import './MercatoDelGiorno.css';

function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function MercatoDelGiorno() {
  const [offers, setOffers] = useState(null);
  const [owned, setOwned] = useState(new Set());
  const [remaining, setRemaining] = useState(msUntilMidnight());

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([api.get('/cards?size=200'), api.get('/me/collection?size=200')]).then(
      ([cardsResult, collectionResult]) => {
        if (cancelled) return;
        const cards = cardsResult.status === 'fulfilled' ? cardsResult.value.content : [];
        setOffers(marketOffers(cards));
        if (collectionResult.status === 'fulfilled') {
          setOwned(new Set(collectionResult.value.content.map((card) => card.code)));
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setRemaining(msUntilMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="market" aria-labelledby="market-title">
      <header className="market__header">
        <div>
          <p className="eyebrow">Carte singole</p>
          <h2 id="market-title" className="section-header__title">
            Mercato del giorno <span className="market__badge">In arrivo</span>
          </h2>
          <p className="market__hint">
            Ogni giorno 6 carte diverse, uguali per tutti i giocatori. Costano più dei pacchetti, ma
            scegli tu cosa prendere.
          </p>
        </div>
        <p className="market__countdown">
          <span>Nuove carte tra</span>
          <strong>{formatCountdown(remaining)}</strong>
        </p>
      </header>

      {offers === null ? (
        <p className="market__hint">Caricamento del mercato…</p>
      ) : (
        <ul className="market__grid" role="list">
          {offers.map(({ card, price }) => {
            const isOwned = owned.has(card.code);
            return (
              <li key={card.code} className="market__offer">
                <FighterCard fighter={toFighter(card)} />
                <div className="market__footer">
                  <Price amount={price} size="sm" />
                  <button type="button" className="button button--secondary market__buy" disabled>
                    {isOwned ? 'Già tua' : 'In arrivo'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
