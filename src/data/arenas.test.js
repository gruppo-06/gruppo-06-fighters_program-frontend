import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { ARENAS, arenaFor } from './arenas.js';

test('every arena image exists in public/', () => {
  const missing = ARENAS.filter((arena) => !existsSync(`public${arena.image}`));
  assert.deepEqual(missing, []);
});

test('the same match is always played in the same arena', () => {
  assert.equal(arenaFor(42), arenaFor(42));
  assert.equal(arenaFor('42'), arenaFor(42));
});

test('match ids cycle through every arena', () => {
  const arenas = new Set(ARENAS.map((_, index) => arenaFor(index)));
  assert.equal(arenas.size, ARENAS.length);
});

test('a missing or invalid match id still gets an arena', () => {
  for (const matchId of [undefined, null, 'abc', -7]) {
    assert.ok(ARENAS.includes(arenaFor(matchId)));
  }
});
