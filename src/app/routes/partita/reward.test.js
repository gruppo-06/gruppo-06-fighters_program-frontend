import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchReward } from './reward.js';

const movements = [
  { id: 9, amount: -200, type: 'PACK_PURCHASE', reference: 'Pack 3 opened' },
  { id: 8, amount: 50, type: 'MATCH_WIN', reference: 'Match 12 won' },
  { id: 7, amount: 50, type: 'MATCH_WIN', reference: 'Match 7 won' },
  { id: 6, amount: 30, type: 'DAILY', reference: 'Daily bonus' },
];

test('matchReward: crediti della vittoria di questa partita', () => {
  assert.deepEqual(matchReward({ balance: 1250, movements }, 7), { credits: 50, balance: 1250 });
  assert.deepEqual(matchReward({ balance: 1250, movements }, '12'), { credits: 50, balance: 1250 });
});

test('matchReward: nessun premio se il movimento della partita non c’è', () => {
  // Partita vecchia, fuori dagli ultimi movimenti, o persa
  assert.equal(matchReward({ balance: 100, movements }, 70), null);
  // Il riferimento di un'altra partita che contiene lo stesso numero non conta
  assert.equal(matchReward({ balance: 100, movements }, 1), null);
});

test('matchReward: risposta assente o senza movimenti', () => {
  assert.equal(matchReward(null, 7), null);
  assert.equal(matchReward({ balance: 0 }, 7), null);
  assert.equal(matchReward({ balance: 0, movements: [] }, 7), null);
});
