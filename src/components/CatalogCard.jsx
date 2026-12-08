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
 * Card composed from the layers in public/images/cards
 * (illustration, rarity frame, faction and class emblems) with name and stats as text.
 * Used by Catalogo and Collezione, which show the same cards.
 *
 * @param {object} fighter  object built by toFighter (services/cards.js)
 * @param {boolean} [owned=true]  false → not-owned card (reduced opacity)
 */
export default function CatalogCard({ fighter, owned = true }) {
  const { faction, role, rarity, image, stats } = fighter;
  const layers = cardLayers(fighter);
  // Local illustration first; if it fails to load, fall back once to the backend one
  const [art, setArt] = useState(layers.illustration ?? image);
  const handleArtError = () => {
    if (image && art !== image) setArt(image);
  };

  const classes = ['catalog-card', `catalog-card--${rarity}`, !owned && 'is-locked']
    .filter(Boolean)
    .join(' ');

  return (
    <article className={classes}>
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
