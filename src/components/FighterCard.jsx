import Icon from './Icon.jsx';
import { RARITY_LABELS } from './rarity.js';
import Tag from './Tag.jsx';
import './FighterCard.css';

const STATS = [
  { key: 'atk', label: 'ATK', title: 'Attacco' },
  { key: 'def', label: 'DEF', title: 'Difesa' },
  { key: 'vel', label: 'VEL', title: 'Velocità' },
  { key: 'crt', label: 'CRT', title: 'Critico' },
];

/** Cornici ufficiali delle carte, una per rarità (proposta grafica dei fighter). */
const FRAMED_RARITIES = new Set(['comune', 'rara', 'epica', 'leggendaria']);

const FACTION_EMBLEMS = {
  Africana: 'africana',
  Eurasiatica: 'euroasiatica',
  Euroatlantica: 'euroatlantica',
  'Indo-Pacifica': 'indopacifica',
  Panamericana: 'indoamericana',
};

const CLASS_ICONS = {
  Combattenti: 'combattenti',
  Assassini: 'assassini',
  Specialisti: 'specialisti',
  Colossi: 'colossi',
  Sentinelle: 'sentinelle',
};

/** Slot per le sottocarte in base alla rarità (stesse regole del backend). */
const SUBCARD_SLOTS = { comune: 3, rara: 2, epica: 1, leggendaria: 0 };

/** Posizione dei valori nelle barre della cornice: ATK e SPD in alto, DEF e CRT sotto. */
const FRAME_STATS = [
  { key: 'atk', title: 'Attacco', slot: 'atk' },
  { key: 'vel', title: 'Velocità', slot: 'spd' },
  { key: 'def', title: 'Difesa', slot: 'def' },
  { key: 'crt', title: 'Critico', slot: 'crt' },
];

/**
 * Carta fighter (Figma: FighterCard).
 * Le carte con una rarità hanno la cornice ufficiale: illustrazione sotto, cornice del colore della rarità
 * sopra, emblema della fazione nel cerchio, icona della classe nel rombo, valori nelle barre.
 * Le carte Effetto (senza cornice ufficiale) usano il layout semplice.
 * Le misure interne sono in `cqi`: basta dimensionare la carta dall'esterno (es. width: 15rem).
 *
 * @param {object} fighter  { number, name, role, region, faction, element, rarity, image, stats,
 *                            subcards, maxSubcards, ability, description }
 * @param {boolean} [owned=true]  false → carta non posseduta (opacità 40%)
 */
export default function FighterCard({ fighter, owned = true, className = '' }) {
  if (FRAMED_RARITIES.has(fighter.rarity)) {
    return <FramedCard fighter={fighter} owned={owned} className={className} />;
  }
  return <PlainCard fighter={fighter} owned={owned} className={className} />;
}

function FramedCard({ fighter, owned, className }) {
  const {
    number,
    name,
    role,
    faction,
    rarity,
    image,
    stats = {},
    subcards = 0,
    maxSubcards = SUBCARD_SLOTS[fighter.rarity],
    ability,
  } = fighter;
  const emblem = FACTION_EMBLEMS[faction];
  const classIcon = CLASS_ICONS[role];
  const classes = [
    'fighter-card',
    'fighter-card--framed',
    `fighter-card--${rarity}`,
    !owned && 'is-locked',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={classes} aria-label={`${name}, ${RARITY_LABELS[rarity] ?? rarity}`}>
      <div className="fighter-card__window">
        {image ? (
          <img src={image} alt="" loading="lazy" />
        ) : (
          <Icon name="image" size={24} className="fighter-card__placeholder" />
        )}
      </div>
      <img
        className="fighter-card__frame"
        src={`/images/cards/cornici/layout-${rarity}.webp`}
        alt=""
      />
      {emblem && (
        <img
          className="fighter-card__emblem"
          src={`/images/cards/fazioni/${emblem}.webp`}
          alt={faction}
          title={faction}
        />
      )}
      {classIcon && (
        <img
          className="fighter-card__class"
          src={`/images/cards/classi/${classIcon}.webp`}
          alt={role}
          title={role}
        />
      )}
      <h3 className="fighter-card__title">{name}</h3>
      <dl className="fighter-card__values">
        {FRAME_STATS.map(({ key, title, slot }) => (
          <div key={key} className={`fighter-card__value fighter-card__value--${slot}`}>
            <dt className="visually-hidden">{title}</dt>
            <dd>{stats[key] ?? '–'}</dd>
          </div>
        ))}
      </dl>
      <p className="fighter-card__footer">
        <span>
          {number}
          {role && ` · ${role}`}
        </span>
        {ability ? (
          <Icon name="star" size={12} className="fighter-card__footer-icon" />
        ) : (
          maxSubcards > 0 && (
            <span
              className="fighter-card__footer-slots"
              role="img"
              aria-label={`Sottocarte ${subcards} su ${maxSubcards}`}
            >
              {Array.from({ length: maxSubcards }, (_, i) => (
                <span key={i} className={i < subcards ? 'is-filled' : undefined} />
              ))}
            </span>
          )
        )}
      </p>
    </article>
  );
}

function PlainCard({ fighter, owned, className }) {
  const {
    number,
    name,
    role,
    region,
    element,
    rarity,
    image,
    stats,
    subcards = 0,
    maxSubcards = 3,
    ability,
    description,
  } = fighter;
  const isEffect = rarity === 'effetto';

  const classes = ['fighter-card', `fighter-card--${rarity}`, !owned && 'is-locked', className]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={classes}>
      <div className="fighter-card__art">
        {image ? (
          <img src={image} alt="" loading="lazy" />
        ) : (
          <Icon name="image" size={24} className="fighter-card__placeholder" />
        )}
        <span className="fighter-card__number">#{number}</span>
        <Tag tone={isEffect ? 'outline' : rarity} className="fighter-card__rarity">
          {RARITY_LABELS[rarity] ?? rarity}
        </Tag>
        {element && <span className="fighter-card__element">{element}</span>}
      </div>

      <div className="fighter-card__body">
        <h3 className="fighter-card__name">{name}</h3>
        <p className="fighter-card__meta">{isEffect ? 'Carta Effetto' : `${role} · ${region}`}</p>

        {isEffect ? (
          <p className="fighter-card__description">{description}</p>
        ) : (
          <>
            <dl className="fighter-card__stats">
              {STATS.map(({ key, label, title }) => (
                <div key={key}>
                  <dt>
                    <abbr title={title}>{label}</abbr>
                  </dt>
                  <dd>{stats[key]}</dd>
                </div>
              ))}
            </dl>

            {ability ? (
              <p className="fighter-card__ability">
                <Icon name="star" size={16} className="fighter-card__ability-icon" />
                {ability}
              </p>
            ) : (
              <p className="fighter-card__subcards">
                Sottocarte
                <span
                  className="fighter-card__slots"
                  role="img"
                  aria-label={`${subcards} su ${maxSubcards}`}
                >
                  {Array.from({ length: maxSubcards }, (_, i) => (
                    <span key={i} className={i < subcards ? 'is-filled' : undefined} />
                  ))}
                </span>
              </p>
            )}
          </>
        )}
      </div>
    </article>
  );
}
