import { useState } from 'react';
import { cardLayers } from './cardLayers.js';
import './CatalogCard.css';

/** Ordine delle caselle stampate sulla cornice: ATK, SPD (= VEL), DEF, CRT */
const STATS = [
  { key: 'atk', label: 'ATK', title: 'Attacco' },
  { key: 'vel', label: 'VEL', title: 'Velocità' },
  { key: 'def', label: 'DEF', title: 'Difesa' },
  { key: 'crt', label: 'CRT', title: 'Critico' },
];

/**
 * Carta del catalogo composta dagli strati in public/images/cards
 * (illustrazione, cornice di rarità, emblemi di fazione e classe) con nome e statistiche come testo.
 * Solo per la pagina catalogo: le altre schermate usano FighterCard.
 *
 * @param {object} fighter  oggetto di toFighter (services/cards.js)
 */
export default function CatalogCard({ fighter }) {
  const { faction, role, rarity, image, stats } = fighter;
  const layers = cardLayers(fighter);
  // Prima l'illustrazione locale; se non si carica, una sola volta quella del backend
  const [art, setArt] = useState(layers.illustration ?? image);
  const handleArtError = () => {
    if (image && art !== image) setArt(image);
  };

  return (
    <article className={`catalog-card catalog-card--${rarity}`}>
      {art && (
        <img
          className="catalog-card__art"
          src={art}
          alt=""
          loading="lazy"
          onError={handleArtError}
        />
      )}
      <img className="catalog-card__frame" src={layers.frame} alt="" loading="lazy" />
      {layers.factionEmblem && (
        <img
          className="catalog-card__faction"
          src={layers.factionEmblem}
          alt={faction}
          loading="lazy"
        />
      )}
      {layers.classEmblem && (
        <img className="catalog-card__class" src={layers.classEmblem} alt={role} loading="lazy" />
      )}

      <h3 className="catalog-card__name" style={{ '--name-len': layers.displayName.length }}>
        {layers.displayName}
      </h3>
      <p className="visually-hidden">Rarità: {layers.rarityLabel}</p>

      <dl className="catalog-card__stats">
        {STATS.map(({ key, label, title }) => (
          <div key={key} className={`catalog-card__stat catalog-card__stat--${key}`}>
            <dt className="visually-hidden">
              <abbr title={title}>{label}</abbr>
            </dt>
            <dd>{stats?.[key] ?? '–'}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
