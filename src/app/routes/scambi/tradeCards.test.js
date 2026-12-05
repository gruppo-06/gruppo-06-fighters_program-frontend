import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  actionErrorMessage,
  filterCards,
  filterFriends,
  offerableCards,
  proposeError,
  requestableCards,
  setCardQuantity,
  tradeRequestBody,
  validateTrade,
} from './tradeCards.js';

const collection = [
  { cardId: 7, code: 'EA02', name: 'Bravo', rarity: 'Rara', quantity: 2 },
  { cardId: 3, code: 'AF01', name: 'Alfa', rarity: 'Comune', quantity: 1 },
  { cardId: 9, code: 'EA03', name: 'Zero', rarity: 'Comune', quantity: 0 },
];

test('offerableCards lists owned cards by code with their copies as limit', () => {
  assert.deepEqual(
    offerableCards(collection).map(({ code, max }) => [code, max]),
    [
      ['AF01', 1],
      ['EA02', 2],
    ],
  );
});

test('requestableCards prefers the catalog id', () => {
  const { available, unavailable } = requestableCards([{ id: 42, code: 'IP01', name: 'X' }], []);
  assert.equal(unavailable, 0);
  assert.equal(available[0].cardId, 42);
});

test('requestableCards falls back to the collection and counts unknown ids', () => {
  const catalog = [
    { code: 'EA02', name: 'Bravo' },
    { code: 'PA05', name: 'Ignota' },
  ];
  const { available, unavailable } = requestableCards(catalog, collection);
  assert.deepEqual(
    available.map(({ code, cardId }) => [code, cardId]),
    [['EA02', 7]],
  );
  assert.equal(unavailable, 1);
});

test('tradeRequestBody keeps only cardId and quantity and trims the nickname', () => {
  const body = tradeRequestBody(
    '  luca ',
    [{ cardId: 3, quantity: 2, name: 'Alfa' }],
    [{ cardId: 7, quantity: 1, code: 'EA02' }],
  );
  assert.deepEqual(body, {
    recipientNickname: 'luca',
    offered: [{ cardId: 3, quantity: 2 }],
    requested: [{ cardId: 7, quantity: 1 }],
  });
});

test('setCardQuantity adds, caps at owned copies, updates and removes', () => {
  const option = { cardId: 3, code: 'AF01', name: 'Alfa', max: 2 };
  let items = setCardQuantity([], option, 1);
  assert.deepEqual(
    items.map(({ cardId, quantity }) => [cardId, quantity]),
    [[3, 1]],
  );
  items = setCardQuantity(items, option, 5);
  assert.equal(items[0].quantity, 2);
  assert.deepEqual(setCardQuantity(items, option, 0), []);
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
  const card = [{ cardId: 1, quantity: 1 }];
  assert.deepEqual(Object.keys(validateTrade('  ', [], [])), ['nickname', 'offered', 'requested']);
  assert.match(validateTrade('', card, card).nickname, /Scrivi il nickname/);
  assert.match(validateTrade('lu', card, card).nickname, /troppo corto/);
  assert.deepEqual(validateTrade('luca', card, card), {});
});

test('proposeError points each server error at the part to fix', () => {
  assert.deepEqual(
    proposeError(422, 'The recipient does not own enough copies', 'luca').field,
    'requested',
  );
  assert.match(
    proposeError(422, 'The recipient does not own enough copies', ' luca ').text,
    /@luca non possiede/,
  );
  assert.equal(
    proposeError(422, 'You do not have enough uncommitted copies', 'luca').field,
    'offered',
  );
  const notFound = proposeError(404, 'User not found: x', 'x');
  assert.equal(notFound.field, 'nickname');
  assert.match(notFound.text, /Nessun giocatore si chiama @x/);
  assert.equal(proposeError(400, 'You cannot trade with yourself', 'me').field, 'nickname');
  assert.equal(proposeError(null, '', 'x').field, 'form');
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
