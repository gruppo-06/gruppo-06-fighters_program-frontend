// The skins shop lives in the shop as a second section (issue #61): packs and
// skins share the /negozio route. The active section is kept in the query
// string so links can be shared and the browser Back button behaves normally.
export const SHOP_SECTIONS = [
  { id: 'packs', label: 'Pacchetti', to: '/negozio' },
  { id: 'skin', label: 'Skin', to: '/negozio?sezione=skin' },
];

// Reads the active section from the query string; missing or unknown values
// fall back to the packs section.
export function shopSectionFromSearch(search) {
  const section = new URLSearchParams(search).get('sezione');
  return SHOP_SECTIONS.some(({ id }) => id === section) ? section : 'packs';
}
