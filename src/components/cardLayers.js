/**
 * Strati grafici di una carta del catalogo (cornice, emblemi, illustrazione) in public/images/cards.
 * I file non vengono rinominati: i nomi del backend si mappano qui
 * (es. Panamericana → fazioni/indoamericana.webp, illustrazioni/panamericane/).
 * Nessun import con import.meta.env: il modulo gira anche sotto Node (npm test).
 */
const ROOT = '/images/cards';

/** Fazione del backend → [emblema in fazioni/, cartella in illustrazioni/] */
const FACTION_FILES = Object.freeze({
  Africana: ['africana', 'africane'],
  Eurasiatica: ['euroasiatica', 'euroasiatiche'],
  Euroatlantica: ['euroatlantica', 'euroatlantiche'],
  'Indo-Pacifica': ['indopacifica', 'indopacifiche'],
  Panamericana: ['indoamericana', 'panamericane'],
});

const CLASSES = Object.freeze(['Combattenti', 'Assassini', 'Specialisti', 'Colossi', 'Sentinelle']);
const FRAMES = Object.freeze(['comune', 'rara', 'epica', 'leggendaria']);

/**
 * @param {{ name: string, faction: string, role: string, rarity: string }} fighter  (vedi toFighter)
 * @returns {{ frame: string, factionEmblem: string|null, classEmblem: string|null, illustration: string|null }}
 */
export function cardLayers({ name, faction, role, rarity }) {
  const factionFiles = FACTION_FILES[faction];
  const frame = FRAMES.includes(rarity) ? rarity : 'comune';
  const suffix = rarity === 'leggendaria' ? '(Leggendaria)' : '';
  const fileName = `${(name ?? '').trim().normalize('NFC')}${suffix} 1`;

  return {
    frame: `${ROOT}/cornici/layout-${frame}.webp`,
    factionEmblem: factionFiles ? `${ROOT}/fazioni/${factionFiles[0]}.webp` : null,
    classEmblem: CLASSES.includes(role) ? `${ROOT}/classi/${role.toLowerCase()}.webp` : null,
    illustration: factionFiles
      ? `${ROOT}/illustrazioni/${factionFiles[1]}/${encodeURIComponent(fileName)}.webp`
      : null,
  };
}
