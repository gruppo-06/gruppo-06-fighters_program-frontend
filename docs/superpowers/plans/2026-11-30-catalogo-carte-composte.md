# Catalogo: carte composte — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the catalogue cards as finished cards stacked from the layer images in `public/images/cards/`.

**Architecture:** The pure module `cardLayers.js` maps a `fighter` (from `toFighter`) to the
layer image URLs. The new component `CatalogCard` stacks the illustration, frame and emblems in
HTML/CSS with `cqi` sizing, and places real text over the frame. `catalogo.jsx` renders a grid of
`CatalogCard` in place of `CardGrid`. `FighterCard` and `CardGrid` are not touched.

**Tech Stack:** React 19, Vite 8, plain CSS. Tests use Node's built-in `node:test` (Node 24), so
no new dependencies are added.

**Spec:** `docs/superpowers/specs/2026-11-30-catalogo-carte-composte-design.md`

## Global Constraints

- Catalogue only: do not modify `FighterCard.*`, `CardGrid.jsx`, or any `src/app/**` file.
- Do not rename or move files in `public/images/cards/`, and make no backend changes.
- Illustration: the local file first, then `fighter.image` (backend `/api/cards/{code}/image`) on load error.
- Faction emblem goes in the round slot top-left, class emblem in the slanted box top-right, name in the top banner.
- Stat boxes in frame order: ATK, SPD (shows the `vel` value), DEF, CRT.
- An unknown rarity uses `cornici/layout-comune.webp`.
- Public assets are served from `/images/cards/...` (the `public/` prefix is dropped).
- `cardLayers.js` must not import anything that uses `import.meta.env`, so it can run under plain Node.

## Review Focus

1. **Accented name in decomposed Unicode (NFD) from the backend:** it must produce the same URL as the precomposed (NFC) form. Covered by a test in Task 1.
2. **Missing or unknown faction or class:** the emblem is `null` and no broken `<img>` is rendered. A card with no faction has no local illustration and uses the backend image directly. Covered in Tasks 1 and 2.
3. **The local illustration is missing and the backend image also fails:** swap to the backend image only once, never in an endless `onError` loop. Covered in Task 2.
4. **Long names** such as `Valentina Rojas` and `Oksana Hrytsenko` at the narrowest grid width: the text stays inside the banner. Covered in Task 3's browser check.
5. **Name with surrounding whitespace:** trim it before building the path. Covered in Task 1.

---

### Task 1: Layer mapping module

**Files:**

- Create: `src/components/cardLayers.js`
- Create: `src/components/cardLayers.test.js`
- Modify: `package.json` (add `"test": "node --test src/"` to `scripts`)

**Interfaces:**

- Produces: `cardLayers(fighter: { name: string, faction: string, role: string, rarity: string }) => { frame: string, factionEmblem: string|null, classEmblem: string|null, illustration: string|null }`

Mapping tables come from the spec's "Mapping" section. `role` holds the fighter class
(`toFighter` sets `role = fighterClass ?? faction`), so `classEmblem` is non-null only when
`role` is one of `Combattenti, Assassini, Specialisti, Colossi, Sentinelle`. The illustration path
is `/images/cards/illustrazioni/<folder>/` plus `encodeURIComponent(name.trim().normalize('NFC') + suffix + ' 1') + '.webp'`,
where `suffix` is `'(Leggendaria)'` when `rarity === 'leggendaria'` and `''` otherwise.

- [ ] **Step 1: Write the failing tests** in `cardLayers.test.js` (`import { test } from 'node:test'; import assert from 'node:assert/strict';`):

```js
test('comune africana colossi', () => {
  assert.deepEqual(
    cardLayers({ name: 'Musa Bello', faction: 'Africana', role: 'Colossi', rarity: 'comune' }),
    {
      frame: '/images/cards/cornici/layout-comune.webp',
      factionEmblem: '/images/cards/fazioni/africana.webp',
      classEmblem: '/images/cards/classi/colossi.webp',
      illustration: '/images/cards/illustrazioni/africane/Musa%20Bello%201.webp',
    },
  );
});
test('panamericana maps to indoamericana emblem and panamericane folder; legendary suffix', () => {
  const l = cardLayers({
    name: 'Valentina Rojas',
    faction: 'Panamericana',
    role: 'Assassini',
    rarity: 'leggendaria',
  });
  assert.equal(l.factionEmblem, '/images/cards/fazioni/indoamericana.webp');
  assert.equal(l.frame, '/images/cards/cornici/layout-leggendaria.webp');
  assert.equal(
    l.illustration,
    '/images/cards/illustrazioni/panamericane/Valentina%20Rojas(Leggendaria)%201.webp',
  );
});
test('eurasiatica and indo-pacifica emblems', () => {
  assert.equal(
    cardLayers({ name: 'X', faction: 'Eurasiatica', role: 'Colossi', rarity: 'rara' })
      .factionEmblem,
    '/images/cards/fazioni/euroasiatica.webp',
  );
  assert.equal(
    cardLayers({ name: 'X', faction: 'Indo-Pacifica', role: 'Colossi', rarity: 'rara' })
      .illustration,
    '/images/cards/illustrazioni/indopacifiche/X%201.webp',
  );
});
test('NFD and NFC names give the same URL', () => {
  const nfc = cardLayers({
    name: 'Aya Koné',
    faction: 'Africana',
    role: 'Colossi',
    rarity: 'comune',
  });
  const nfd = cardLayers({
    name: 'Aya Koné'.normalize('NFD'),
    faction: 'Africana',
    role: 'Colossi',
    rarity: 'comune',
  });
  assert.equal(nfd.illustration, nfc.illustration);
});
test('name is trimmed', () => {
  assert.equal(
    cardLayers({ name: ' Musa Bello ', faction: 'Africana', role: 'Colossi', rarity: 'comune' })
      .illustration,
    '/images/cards/illustrazioni/africane/Musa%20Bello%201.webp',
  );
});
test('unknown rarity falls back to comune frame', () => {
  assert.equal(
    cardLayers({ name: 'X', faction: 'Africana', role: 'Colossi', rarity: 'effetto' }).frame,
    '/images/cards/cornici/layout-comune.webp',
  );
});
test('unknown faction and class give null emblems and no illustration', () => {
  const l = cardLayers({ name: 'X', faction: 'Atlantide', role: 'Atlantide', rarity: 'comune' });
  assert.equal(l.factionEmblem, null);
  assert.equal(l.classEmblem, null);
  assert.equal(l.illustration, null);
});
```

- [ ] **Step 2: Run them to verify they fail.** Run `npm test`. Expected: FAIL because `cardLayers.js` cannot be found.
- [ ] **Step 3: Implement `cardLayers` in `src/components/cardLayers.js`.** Write it as a named export, with frozen lookup objects for factions and the class list.
- [ ] **Step 4: Run the tests to verify they pass.** Run `npm test`. Expected: 7 tests passing.
- [ ] **Step 5: Commit.**

```bash
git add src/components/cardLayers.js src/components/cardLayers.test.js package.json
git commit -m "feat(catalogo): map fighters to card layer images"
```

### Task 2: `CatalogCard` component

**Files:**

- Create: `src/components/CatalogCard.jsx`
- Create: `src/components/CatalogCard.css`

**Interfaces:**

- Consumes: `cardLayers` from Task 1, and the `fighter` shape from `toFighter` (`name, faction, role, rarity, image, stats.{atk,def,vel,crt}, number`).
- Produces: `export default function CatalogCard({ fighter })`, which renders `<article class="catalog-card catalog-card--<rarity>">`.

Markup, from bottom to top:

- The illustration `<img alt="">` fills the frame's window.
- The frame `<img alt="">` covers the whole card.
- The faction emblem `<img alt={faction}>` sits in the round slot, and the class emblem `<img alt={role}>` in the slanted slot. Render each emblem only when its URL is non-null.
- `<h3>` holds the name, in the banner.
- `<dl>` holds four `<div><dt><abbr title>…</abbr></dt><dd>…</dd></div>` entries positioned over the stat boxes. Hide each `dt` visually with the existing `.visually-hidden` class, because the frame already prints the label.

Root CSS: `container-type: inline-size; position: relative; aspect-ratio: <frame width>/<frame height>`.
Read the frame size with `file` or by loading the image in the browser. Measure slot positions on
the frame as percentages, and use `cqi` units for type.

- [ ] **Step 1: Implement the illustration source state.** Use `useState(layers.illustration ?? fighter.image)`. The `onError` handler sets the source to `fighter.image` only while the current source differs from it, so the swap happens once and never loops.
- [ ] **Step 2: Write markup and CSS** following the layout above.
- [ ] **Step 3: Check the frame window's transparency.** Load one card in the browser (Task 3 wiring is needed, so do Steps 3 and 4 after Task 3 Step 1 if working strictly in order). If the window is white, add a `mask-image` cut-out to the frame layer.
- [ ] **Step 4: Run lint.** Run `npm run lint`. Expected: no errors.
- [ ] **Step 5: Commit.**

```bash
git add src/components/CatalogCard.jsx src/components/CatalogCard.css
git commit -m "feat(catalogo): composed card component from layer images"
```

### Task 3: Wire into the catalogue and verify in the browser

**Files:**

- Modify: `src/pages/catalogo.jsx` (replace `<CardGrid cards={visibleCards} />`)
- Modify: `src/components/CardGrid.css` (catalogue section only, if the column minimum needs to change)

**Interfaces:**

- Consumes: `CatalogCard` from Task 2.

- [ ] **Step 1: Render the grid.** Render `<ul className="card-grid" role="list">` with one `<li key={card.number}><CatalogCard fighter={card} /></li>` per card. Keep the empty-state `<p>Nessuna carta da mostrare.</p>`.
- [ ] **Step 2: Run the build.** Run `npm run build`. Expected: exit 0.
- [ ] **Step 3: Browser check** with `npm run dev` and the backend reachable through `VITE_API_URL`. Confirm all of the following:
  - every card shows its frame, both emblems, the name and four numbers;
  - the faction filter works;
  - at 375px width the long names stay inside the banner;
  - the browser console has no errors.
- [ ] **Step 4: List fallbacks.** In the browser console, list the cards whose shown `<img>` source contains `/api/cards/`. Report that list to the user; it should be empty.
- [ ] **Step 5: Commit.**

```bash
git add src/pages/catalogo.jsx src/components/CardGrid.css
git commit -m "feat(catalogo): show composed cards in the catalogue"
```
