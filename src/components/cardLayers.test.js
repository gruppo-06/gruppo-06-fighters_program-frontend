import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardLayers } from './cardLayers.js';

const base = { faction: 'Africana', role: 'Colossi', rarity: 'comune' };

test('comune africana colossi', () => {
  assert.deepEqual(cardLayers({ ...base, name: 'Musa Bello' }), {
    frame: '/images/cards/cornici/layout-comune.webp',
    rarityLabel: 'Comune',
    displayName: 'Musa Bello',
    factionEmblem: '/images/cards/fazioni/africana.webp',
    classEmblem: '/images/cards/classi/colossi.webp',
    illustration: '/images/cards/illustrazioni/africane/Musa%20Bello%201.webp',
  });
});

test('panamericana maps to indoamericana emblem and panamericane folder; legendary suffix', () => {
  const l = cardLayers({
    name: 'Valentina Rojas',
    faction: 'Panamericana',
    role: 'Assassini',
    rarity: 'leggendaria',
  });
  assert.equal(l.factionEmblem, '/images/cards/fazioni/indoamericana.webp');
  assert.equal(l.frame, '/images/cards/cornici/layout-leggendaria.webp');
  assert.equal(
    l.illustration,
    '/images/cards/illustrazioni/panamericane/Valentina%20Rojas(Leggendaria)%201.webp',
  );
});

test('eurasiatica and indo-pacifica', () => {
  assert.equal(
    cardLayers({ ...base, name: 'X', faction: 'Eurasiatica', rarity: 'rara' }).factionEmblem,
    '/images/cards/fazioni/euroasiatica.webp',
  );
  assert.equal(
    cardLayers({ ...base, name: 'X', faction: 'Indo-Pacifica', rarity: 'rara' }).illustration,
    '/images/cards/illustrazioni/indopacifiche/X%201.webp',
  );
});

test('NFD and NFC names give the same URL', () => {
  const nfc = cardLayers({ ...base, name: 'Aya Koné'.normalize('NFC') });
  const nfd = cardLayers({ ...base, name: 'Aya Koné'.normalize('NFD') });
  assert.equal(nfd.illustration, nfc.illustration);
});

test('name is trimmed', () => {
  assert.equal(
    cardLayers({ ...base, name: ' Musa Bello ' }).illustration,
    '/images/cards/illustrazioni/africane/Musa%20Bello%201.webp',
  );
});

test('unknown rarity falls back to comune frame', () => {
  assert.equal(
    cardLayers({ ...base, name: 'X', rarity: 'effetto' }).frame,
    '/images/cards/cornici/layout-comune.webp',
  );
});

test('rarity label for screen readers', () => {
  assert.equal(
    cardLayers({ ...base, name: 'X', rarity: 'leggendaria' }).rarityLabel,
    'Leggendaria',
  );
  assert.equal(cardLayers({ ...base, name: 'X', rarity: 'effetto' }).rarityLabel, 'Comune');
});

test('missing name gives an empty display name instead of throwing', () => {
  assert.equal(cardLayers({ ...base, name: undefined }).displayName, '');
  assert.equal(cardLayers({ ...base, name: ' Aya Koné'.normalize('NFD') }).displayName, 'Aya Koné');
});

test('unknown faction and class give null emblems and no illustration', () => {
  const l = cardLayers({ name: 'X', faction: 'Atlantide', role: 'Atlantide', rarity: 'comune' });
  assert.equal(l.factionEmblem, null);
  assert.equal(l.classEmblem, null);
  assert.equal(l.illustration, null);
});
