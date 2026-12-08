import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectionCards } from './collectionCards.js';

const catalog = [
  {
    code: 'AF01',
    name: 'Musa Bello',
    fighterClass: 'Colossi',
    country: 'Nigeria',
    faction: 'Africana',
    rarity: 'Comune',
    atk: 8,
    def: 7,
    vel: 3,
    crt: 2,
  },
  { code: 'EA02', name: 'Brava', fighterClass: 'Assassini', rarity: 'Rara', country: 'Svizzera' },
  { code: 'IP03', name: 'Zoe', fighterClass: 'Sentinelle', rarity: 'Epica', country: 'Thailandia' },
];

test('merges the owned copies by code and keeps the catalogue order', () => {
  const collection = [
    { code: 'AF01', quantity: 2 },
    { code: 'IP03', quantity: 1 },
  ];
  assert.deepEqual(
    collectionCards(catalog, collection).map(({ code, quantity }) => [code, quantity]),
    [
      ['AF01', 2],
      ['EA02', 0],
      ['IP03', 1],
    ],
  );
});

test('keeps the rest of the catalogue card data intact', () => {
  const [card] = collectionCards(catalog, [{ code: 'AF01', quantity: 1 }]);
  assert.equal(card.code, 'AF01');
  assert.equal(card.name, 'Musa Bello');
  assert.equal(card.fighterClass, 'Colossi');
  assert.equal(card.country, 'Nigeria');
  assert.equal(card.faction, 'Africana');
  assert.equal(card.rarity, 'Comune');
  assert.equal(card.atk, 8);
});

test('a catalogue card without copies in the collection is not owned', () => {
  const cards = collectionCards(catalog, []);
  assert.deepEqual(
    cards.map(({ code, quantity }) => [code, quantity]),
    [
      ['AF01', 0],
      ['EA02', 0],
      ['IP03', 0],
    ],
  );
});

test('collection codes missing from the catalogue are ignored', () => {
  const cards = collectionCards(catalog, [
    { code: 'EA02', quantity: 3 },
    { code: 'ZZ99', quantity: 9 },
  ]);
  assert.deepEqual(
    cards.map(({ code, quantity }) => [code, quantity]),
    [
      ['AF01', 0],
      ['EA02', 3],
      ['IP03', 0],
    ],
  );
});

test('an empty catalogue gives an empty collection list', () => {
  assert.deepEqual(collectionCards([], [{ code: 'AF01', quantity: 1 }]), []);
});
