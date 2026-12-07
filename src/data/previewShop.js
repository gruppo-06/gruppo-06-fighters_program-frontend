/**
 * Anteprima del nuovo negozio (non ancora nel backend): pacchetti di fazione, Pacchetto Vittoria,
 * pacchetti per rarità e mercato del giorno. Valori provvisori.
 */

/** Grafiche dei pacchetti già acquistabili, per nome del pacchetto nel backend. */
export const PACK_IMAGES = {
  'Pacchetto Base': '/images/packs/base.webp',
  'Pacchetto Avanzato': '/images/packs/avanzato.webp',
  'Pacchetto Leggendario': '/images/packs/leggendario.webp',
};

const factionContents = [
  { rarity: 'Comune', cardCount: 3 },
  { rarity: 'Rara', cardCount: 1 },
  { rarity: 'Epica', cardCount: 1 },
];

export const FACTION_PACKS = [
  { faction: 'Africana', slug: 'africana' },
  { faction: 'Eurasiatica', slug: 'eurasiatica' },
  { faction: 'Euroatlantica', slug: 'euroatlantica' },
  { faction: 'Indo-Pacifica', slug: 'indo-pacifica' },
  { faction: 'Panamericana', slug: 'panamericana' },
].map(({ faction, slug }) => ({
  id: `fazione-${slug}`,
  name: `Confederazione ${faction}`,
  description: `5 carte, tutte della fazione ${faction}.`,
  price: 350,
  totalCards: 5,
  contents: factionContents,
  image: `/images/packs/fazione-${slug}.webp`,
}));

export const VICTORY_PACK = {
  id: 'vittoria',
  name: 'Pacchetto Vittoria',
  description: 'Lo ricevi a ogni battaglia vinta (massimo 3 al giorno).',
  totalCards: 3,
  contents: [
    { rarity: 'Comune', cardCount: 2 },
    { rarity: 'Rara', cardCount: 1 },
  ],
  image: '/images/packs/base.webp',
  priceNote: 'Si ottiene vincendo',
};

export const RARITY_PACKS = [
  {
    id: 'comune',
    name: 'Pacchetto Comune',
    description: '5 carte Comuni di tutte le fazioni.',
    price: 100,
    totalCards: 5,
    contents: [{ rarity: 'Comune', cardCount: 5 }],
    image: '/images/packs/base.webp',
  },
  {
    id: 'raro',
    name: 'Pacchetto Raro',
    description: '2 Rare garantite, da tutte le fazioni.',
    price: 200,
    totalCards: 5,
    contents: [
      { rarity: 'Comune', cardCount: 3 },
      { rarity: 'Rara', cardCount: 2 },
    ],
    image: '/images/packs/base.webp',
  },
  {
    id: 'epico',
    name: 'Pacchetto Epico',
    description: '1 Epica garantita, da tutte le fazioni.',
    price: 400,
    totalCards: 5,
    contents: [
      { rarity: 'Comune', cardCount: 3 },
      { rarity: 'Rara', cardCount: 1 },
      { rarity: 'Epica', cardCount: 1 },
    ],
    image: '/images/packs/avanzato.webp',
  },
  {
    id: 'leggendario',
    name: 'Pacchetto Leggendario',
    description: '1 Leggendaria garantita, da tutte le fazioni.',
    price: 900,
    totalCards: 5,
    contents: [
      { rarity: 'Comune', cardCount: 2 },
      { rarity: 'Rara', cardCount: 1 },
      { rarity: 'Epica', cardCount: 1 },
      { rarity: 'Leggendaria', cardCount: 1 },
    ],
    image: '/images/packs/leggendario.webp',
  },
];

/** Crediti ottenuti da un doppione trovato in un pacchetto. */
export const DUPLICATE_CREDITS = { Comune: 10, Rara: 25, Epica: 60, Leggendaria: 150 };

/** Carte del mercato del giorno: quante per rarità e a che prezzo. */
export const MARKET_SLOTS = [
  { rarity: 'Comune', count: 2, price: 150 },
  { rarity: 'Rara', count: 2, price: 400 },
  { rarity: 'Epica', count: 1, price: 1000 },
  { rarity: 'Leggendaria', count: 1, price: 2500 },
];

/** Numero del giorno (ora locale): uguale per tutti nello stesso giorno, cambia a mezzanotte. */
function dayNumber(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** Generatore pseudo-casuale con seme (mulberry32): stessa data, stesse carte. */
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Le carte in vendita oggi, scelte dal catalogo `cards` (GET /cards). */
export function marketOffers(cards, date = new Date()) {
  const random = seededRandom(dayNumber(date));
  return MARKET_SLOTS.flatMap(({ rarity, count, price }) => {
    const pool = cards.filter((card) => card.rarity === rarity);
    const picked = [];
    while (picked.length < Math.min(count, pool.length)) {
      const card = pool[Math.floor(random() * pool.length)];
      if (!picked.includes(card)) picked.push(card);
    }
    return picked.map((card) => ({ card, price }));
  });
}

/** Millisecondi alla prossima mezzanotte locale, quando il mercato cambia. */
export function msUntilMidnight(now = new Date()) {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight - now;
}
