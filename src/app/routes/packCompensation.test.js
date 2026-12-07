import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compensationMessage } from './packCompensation.js';

test('compensationMessage shows the credits granted when a rarity is complete', () => {
  assert.equal(compensationMessage(10), 'Hai già tutte le carte di una rarità: +10 crediti');
  assert.equal(compensationMessage(150), 'Hai già tutte le carte di una rarità: +150 crediti');
});

test('compensationMessage returns no line when the pack granted no credits', () => {
  assert.equal(compensationMessage(0), null);
  assert.equal(compensationMessage(-25), null);
  assert.equal(compensationMessage(undefined), null);
  assert.equal(compensationMessage(null), null);
});
