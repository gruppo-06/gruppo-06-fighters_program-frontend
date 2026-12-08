import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { backdropFor } from './backdrops.js';

const SECTIONS = ['/', '/negozio', '/skin', '/collezione', '/mazzi', '/sfide'];
const MORE_SECTIONS = ['/amici', '/scambi', '/trofei', '/pass'];

test('every section of the player area has a backdrop that exists in public/', () => {
  for (const path of [...SECTIONS, ...MORE_SECTIONS]) {
    const image = backdropFor(path);
    assert.ok(image, `no backdrop for ${path}`);
    assert.ok(existsSync(`public${image}`), `${image} missing for ${path}`);
  }
});

test("the sections with new artwork use the designers' backgrounds", () => {
  for (const section of [
    '/',
    '/negozio',
    '/collezione',
    '/sfide',
    '/amici',
    '/scambi',
    '/trofei',
  ]) {
    assert.match(backdropFor(section), /^\/images\/backgrounds\//, section);
  }
});

test('nested routes use the backdrop of their section', () => {
  assert.equal(backdropFor('/mazzi/12'), backdropFor('/mazzi'));
  assert.equal(backdropFor('/amici/sara'), backdropFor('/amici'));
});

test('routes without artwork have no backdrop', () => {
  assert.equal(backdropFor('/partita'), null);
  assert.equal(backdropFor('/pagina-inesistente'), null);
});
