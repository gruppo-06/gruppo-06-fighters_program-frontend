import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterCollection } from './collectionFilters.js';

const cards = [
  {
    number: 'AF01',
    name: 'Musa Bello',
    faction: 'Africana',
    rarity: 'Comune',
    role: 'Colossi',
    owned: true,
  },
  {
    number: 'EA02',
    name: 'Tiana Rabe',
    faction: 'Europea',
    rarity: 'Rara',
    role: 'Assassini',
    owned: false,
  },
  {
    number: 'IP03',
    name: 'Zoe',
    faction: 'Indo-Pacifica',
    rarity: 'Epica',
    role: 'Sentinelle',
    owned: true,
  },
];

const numbers = (result) => result.map((card) => card.number);

test('without filters every card is visible', () => {
  assert.deepEqual(numbers(filterCollection(cards, {})), ['AF01', 'EA02', 'IP03']);
});

test('the text filter trims, ignores case and matches part of the name', () => {
  assert.deepEqual(numbers(filterCollection(cards, { query: '  musa ' })), ['AF01']);
});

test('faction, rarity and class filters combine', () => {
  const filters = { faction: 'Africana', rarity: 'Comune', cardClass: 'Colossi' };
  assert.deepEqual(numbers(filterCollection(cards, filters)), ['AF01']);
  assert.deepEqual(numbers(filterCollection(cards, { ...filters, rarity: 'Rara' })), []);
});

test('the owned filter keeps only the cards the player owns', () => {
  assert.deepEqual(numbers(filterCollection(cards, { ownedOnly: true })), ['AF01', 'IP03']);
});

test('the owned filter combines with the other filters', () => {
  const filters = { ownedOnly: true, faction: 'Africana' };
  assert.deepEqual(numbers(filterCollection(cards, filters)), ['AF01']);
  assert.deepEqual(numbers(filterCollection(cards, { ...filters, rarity: 'Rara' })), []);
});

test('the owned filter gives an empty list when the player owns no card', () => {
  const unowned = cards.map((card) => ({ ...card, owned: false }));
  assert.deepEqual(filterCollection(unowned, { ownedOnly: true }), []);
});

test('the filter does not change the original list', () => {
  const result = filterCollection(cards, { ownedOnly: true });
  assert.equal(cards.length, 3);
  assert.notEqual(result, cards);
});
