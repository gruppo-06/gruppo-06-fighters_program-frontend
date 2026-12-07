import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHOP_SECTIONS, shopSectionFromSearch } from './shopSections.js';

test('the shop opens on the packs section by default', () => {
  assert.equal(shopSectionFromSearch(''), 'packs');
  assert.equal(shopSectionFromSearch('?sezione=packs'), 'packs');
  assert.equal(shopSectionFromSearch('?sezione=altro'), 'packs');
});

test('the skin section is selected with ?sezione=skin', () => {
  assert.equal(shopSectionFromSearch('?sezione=skin'), 'skin');
  assert.equal(shopSectionFromSearch('sezione=skin&foo=bar'), 'skin');
});

test('both tabs link to sections of the same Negozio route', () => {
  assert.deepEqual(
    SHOP_SECTIONS.map(({ id, label, to }) => ({ id, label, to })),
    [
      { id: 'packs', label: 'Pacchetti', to: '/negozio' },
      { id: 'skin', label: 'Skin', to: '/negozio?sezione=skin' },
    ],
  );
});
