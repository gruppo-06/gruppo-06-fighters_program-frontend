import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DECK_SIZE,
  MAX_COPIES,
  MAX_EPIC,
  MAX_LEGENDARY,
  addBlockReason,
  copyLimit,
  maxCopies,
  summarizeDeck,
} from './deckRules.js';

const BASE = {
  cardId: 'c1',
  number: '01',
  name: 'Kong',
  rarity: 'comune',
};

const makeCard = (overrides = {}) => ({ ...BASE, ...overrides });

const EMPTY_SUMMARY = summarizeDeck({}, new Map());

test('a fighter is owned at most once, so maxCopies caps every owned card at 1', () => {
  assert.equal(copyLimit(makeCard()), MAX_COPIES);
  assert.equal(maxCopies(makeCard({ owned: true, copies: 3 })), 1);
  assert.equal(maxCopies(makeCard({ owned: true, copies: 1 })), 1);
  assert.equal(maxCopies(makeCard({ owned: true, copies: 0 })), 0);
  assert.equal(maxCopies(makeCard({ owned: false, copies: 3 })), 0);
});

test('addBlockReason refuses cards the player does not own', () => {
  const card = makeCard({ owned: false });
  assert.equal(addBlockReason(card, 0, EMPTY_SUMMARY), 'Non posseduta');
  assert.equal(addBlockReason(card, 1, EMPTY_SUMMARY), 'Non posseduta');
});

test('addBlockReason uses the same card only once: already in the deck it is blocked', () => {
  const card = makeCard({ owned: true, copies: 1 });
  assert.equal(addBlockReason(card, 0, EMPTY_SUMMARY), null);

  const cardsById = new Map([[card.cardId, card]]);
  const summary = summarizeDeck({ [card.cardId]: 1 }, cardsById);
  assert.equal(addBlockReason(card, 1, summary), 'Già nel mazzo');
});

test('addBlockReason enforces the legendary and epic limits and the deck size', () => {
  const legendary = makeCard({ rarity: 'leggendaria', owned: true, copies: 1 });
  const legendA = { ...legendary, cardId: 'la' };
  const legendB = { ...legendary, cardId: 'lb' };
  const legDeck = summarizeDeck({ la: 1 }, new Map([[legendA.cardId, legendA]]));
  assert.equal(addBlockReason(legendB, 0, legDeck), `Max ${MAX_LEGENDARY} leggendaria`);

  const epicA = makeCard({ cardId: 'ea', rarity: 'epica', owned: true, copies: 1 });
  const epicB = makeCard({ cardId: 'eb', rarity: 'epica', owned: true, copies: 1 });
  const epicC = makeCard({ cardId: 'ec', rarity: 'epica', owned: true, copies: 1 });
  const epicDeck = summarizeDeck(
    { ea: 1, eb: 1 },
    new Map([
      [epicA.cardId, epicA],
      [epicB.cardId, epicB],
    ]),
  );
  assert.equal(addBlockReason(epicC, 0, epicDeck), `Max ${MAX_EPIC} carte Epiche`);

  const many = Array.from({ length: DECK_SIZE }, (_, i) =>
    makeCard({ cardId: `c${i}`, owned: true, copies: 1 }),
  );
  const fullDeck = Object.fromEntries(many.map((card) => [card.cardId, 1]));
  const full = summarizeDeck(fullDeck, new Map(many.map((card) => [card.cardId, card])));
  assert.equal(
    addBlockReason(makeCard({ cardId: 'z', owned: true, copies: 1 }), 0, full),
    'Mazzo completo',
  );
});

test('summarizeDeck reports a problem when the same fighter appears twice', () => {
  const card = makeCard({ name: 'Kong', owned: true, copies: 1 });
  const cardsById = new Map([[card.cardId, card]]);
  const summary = summarizeDeck({ [card.cardId]: 2 }, cardsById);
  assert.ok(summary.problems.includes(`Troppe copie di Kong`));
  assert.equal(summary.valid, false);
});
