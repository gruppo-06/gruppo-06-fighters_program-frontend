import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  actionErrorMessage,
  filterCards,
  filterFriends,
  offerableCards,
  proposeError,
  requestableCards,
  toggleCard,
  tradeRequestBody,
  validateTrade,
} from './tradeCards.js';

const collection = [
  { cardId: 7, code: 'EA02', name: 'Bravo', rarity: 'Rara', quantity: 2 },
  { cardId: 3, code: 'AF01', name: 'Alfa', rarity: 'Comune', quantity: 1 },
  { cardId: 9, code: 'EA03', name: 'Zero', rarity: 'Comune', quantity: 0 },
];

test('offerableCards lists owned cards by code, one copy each', () => {
  assert.deepEqual(
    offerableCards(collection).map(({ code, max }) => [code, max]),
    [
      ['AF01', 1],
      ['EA02', 1],
    ],
  );
});

test('requestableCards prefers the catalog id', () => {
  const { available, unavailable } = requestableCards([{ id: 42, code: 'IP01', name: 'X' }], []);
  assert.equal(unavailable, 0);
  assert.equal(available[0].cardId, 42);
});

test('requestableCards leaves out the cards the player already owns', () => {
  const catalog = [
    { id: 42, code: 'IP01', name: 'X' },
    { id: 7, code: 'EA02', name: 'Bravo' },
    { id: 3, code: 'AF01', name: 'Alfa' },
  ];
  const { available, unavailable } = requestableCards(catalog, collection);
  assert.deepEqual(
    available.map(({ code, cardId }) => [code, cardId]),
    [['IP01', 42]],
  );
  assert.equal(unavailable, 0);
});

test('requestableCards counts the cards without an id as unavailable', () => {
  const catalog = [
    { code: 'PA05', name: 'Ignota' },
    { code: 'EA02', name: 'Bravo' },
  ];
  const { available, unavailable } = requestableCards(catalog, collection);
  assert.deepEqual(available, []);
  assert.equal(unavailable, 1);
});

test('tradeRequestBody sends only the card ids and trims the nickname', () => {
  const body = tradeRequestBody(
    '  luca ',
    [{ cardId: 3, name: 'Alfa' }],
    [{ cardId: 7, code: 'EA02' }],
  );
  assert.deepEqual(body, {
    recipientNickname: 'luca',
    offered: [{ cardId: 3 }],
    requested: [{ cardId: 7 }],
  });
});

test('toggleCard adds a card to a side and takes it off when chosen again', () => {
  const option = { cardId: 3, code: 'AF01', name: 'Alfa', max: 1 };
  const other = { cardId: 7, code: 'EA02', name: 'Bravo', max: 1 };
  let items = toggleCard([], option);
  assert.deepEqual(
    items.map(({ cardId }) => cardId),
    [3],
  );
  items = toggleCard(items, other);
  assert.deepEqual(
    items.map(({ cardId }) => cardId),
    [3, 7],
  );
  assert.deepEqual(toggleCard(items, option), [other]);
});

test('filterCards matches name or code, ignoring case', () => {
  const options = [
    { code: 'AF01', name: 'Musa Bello' },
    { code: 'EA02', name: 'Tiana Rabe' },
  ];
  assert.deepEqual(
    filterCards(options, 'musa').map((option) => option.code),
    ['AF01'],
  );
  assert.deepEqual(
    filterCards(options, 'ea0').map((option) => option.code),
    ['EA02'],
  );
  assert.equal(filterCards(options, '  ').length, 2);
});

test('validateTrade flags a missing nickname and empty sides', () => {
  const card = [{ cardId: 1 }];
  assert.deepEqual(Object.keys(validateTrade('  ', [], [])), ['nickname', 'offered', 'requested']);
  assert.match(validateTrade('', card, card).nickname, /Scrivi il nickname/);
  assert.match(validateTrade('lu', card, card).nickname, /troppo corto/);
  assert.deepEqual(validateTrade('luca', card, card), {});
});

test('proposeError explains the ALREADY_OWNED error of the backend', () => {
  const error = proposeError(422, 'Card already owned', 'luca', 'ALREADY_OWNED');
  assert.equal(error.field, 'form');
  assert.equal(
    error.text,
    'Il giocatore possiede già una delle carte offerte, oppure tu possiedi già una di quelle richieste.',
  );
});

test('proposeError points each server error at the part to fix', () => {
  const notFound = proposeError(404, 'User not found: x', 'x');
  assert.equal(notFound.field, 'nickname');
  assert.match(notFound.text, /Nessun giocatore si chiama @x/);
  assert.equal(proposeError(400, 'You cannot trade with yourself', 'me').field, 'nickname');
  assert.equal(proposeError(400, 'Quantity must be 1', 'luca').field, 'form');
  assert.equal(proposeError(null, '', 'x').field, 'form');
});

test('proposeError explains duplicates and cards no longer available', () => {
  const duplicate = proposeError(422, 'Already owned', 'luca', 'ALREADY_OWNED');
  assert.equal(duplicate.field, 'form');
  assert.match(duplicate.text, /possiede già/);
  assert.equal(
    proposeError(422, 'You do not have enough uncommitted copies', 'luca', 'INVALID_TRADE').field,
    'offered',
  );
  assert.equal(
    proposeError(422, 'The recipient does not own enough copies', 'luca', 'INVALID_TRADE').field,
    'requested',
  );
});

test('actionErrorMessage names the failed action', () => {
  assert.match(actionErrorMessage(500, 'decline'), /rifiutare/);
  assert.match(actionErrorMessage(409, 'accept'), /non è più in attesa/);
});

test('filterFriends matches part of the nickname and sorts', () => {
  const friends = [{ nickname: 'zeta' }, { nickname: 'Luca' }, { nickname: 'lucia' }];
  assert.deepEqual(
    filterFriends(friends, 'LUC').map((friend) => friend.nickname),
    ['Luca', 'lucia'],
  );
  assert.equal(filterFriends(friends, '').length, 3);
});
