import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canSubmit, initialOpponent, resolveDeckId, submitLabel, summary } from './newMatch.js';

test('initialOpponent: amico solo con un nickname precompilato', () => {
  assert.equal(initialOpponent(''), 'RANDOM');
  assert.equal(initialOpponent('  '), 'RANDOM');
  assert.equal(initialOpponent('luca'), 'FRIEND');
});

test('resolveDeckId: mazzo scelto se esiste, altrimenti il primo', () => {
  const decks = [{ id: 4 }, { id: 9 }];
  assert.equal(resolveDeckId(null, ''), '');
  assert.equal(resolveDeckId([], '4'), '');
  assert.equal(resolveDeckId(decks, ''), '4');
  assert.equal(resolveDeckId(decks, '9'), '9');
  assert.equal(resolveDeckId(decks, '7'), '4');
});

test("canSubmit: serve un mazzo e, per l'amico, un nickname di 3-20 caratteri", () => {
  assert.equal(canSubmit({ deckId: '', opponent: 'RANDOM', nickname: '' }), false);
  assert.equal(canSubmit({ deckId: '4', opponent: 'RANDOM', nickname: '' }), true);
  assert.equal(canSubmit({ deckId: '4', opponent: 'FRIEND', nickname: '   ab ' }), false);
  assert.equal(canSubmit({ deckId: '4', opponent: 'FRIEND', nickname: ' abc ' }), true);
  assert.equal(canSubmit({ deckId: '4', opponent: 'FRIEND', nickname: 'a'.repeat(21) }), false);
});

test('submitLabel: testo del pulsante per avversario e attesa', () => {
  assert.equal(submitLabel('RANDOM', false), 'Gioca ora');
  assert.equal(submitLabel('RANDOM', true), 'Ricerca avversario…');
  assert.equal(submitLabel('FRIEND', false), 'Invia sfida');
  assert.equal(submitLabel('FRIEND', true), 'Invio in corso…');
});

test('summary: riepilogo in una riga', () => {
  assert.equal(
    summary({ deckName: 'Furia', modeLabel: 'Base', opponent: 'RANDOM', nickname: '' }),
    'Furia · Base · avversario casuale',
  );
  assert.equal(
    summary({ deckName: 'Furia', modeLabel: 'Avanzata', opponent: 'FRIEND', nickname: ' luca ' }),
    'Furia · Avanzata · contro @luca',
  );
  assert.equal(
    summary({ deckName: 'Furia', modeLabel: 'Base', opponent: 'FRIEND', nickname: '' }),
    'Furia · Base · contro un amico',
  );
});
