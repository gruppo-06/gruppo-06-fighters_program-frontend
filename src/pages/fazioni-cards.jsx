import { useEffect, useState } from 'react';
import CatalogCard from '../components/CatalogCard.jsx';
import '../components/CardGrid.css';
import { api } from '../services/api.js';
import { toFighter } from '../services/cards.js';
import { mountIsland } from './mountIsland.jsx';

let cardsRequest;

function loadCards() {
  if (!cardsRequest) {
    cardsRequest = api
      .get('/cards?size=100')
      .then((page) => page.content.map((card) => toFighter(card)));
  }
  return cardsRequest;
}

export default function FactionCards({ faction }) {
  const [cards, setCards] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadCards()
      .then((loadedCards) => {
        if (!cancelled) {
          setCards(loadedCards.filter((card) => card.faction === faction).slice(0, 3));
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [faction]);

  if (loadError) {
    return (
      <p className="catalog-status" role="alert">
        Impossibile caricare le carte. Riprova più tardi.
      </p>
    );
  }

  if (!cards) {
    return (
      <p className="catalog-status" aria-live="polite">
        Caricamento delle carte…
      </p>
    );
  }

  if (cards.length === 0) {
    return <p className="catalog-status">Nessuna carta disponibile per questa fazione.</p>;
  }

  return (
    <ul className="card-grid" role="list">
      {cards.map((card) => (
        <li key={card.number}>
          <CatalogCard fighter={card} />
        </li>
      ))}
    </ul>
  );
}

[
  ['panamericana', 'Panamericana'],
  ['eurasiatica', 'Eurasiatica'],
  ['africana', 'Africana'],
  ['euroatlantica', 'Euroatlantica'],
  ['indo-pacifica', 'Indo-Pacifica'],
].forEach(([slug, faction]) => {
  mountIsland(`faction-cards-${slug}`, <FactionCards faction={faction} />);
});
