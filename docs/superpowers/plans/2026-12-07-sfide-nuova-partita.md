# Sfide: pannello "Nuova partita" — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Sfide page's separate "Partita rapida" and "Lancia una sfida" forms with a single "Nuova partita" panel (deck → mode → opponent → one button), and reorder the page around it.

**Architecture:** Pure helpers in `sfide/newMatch.js` (tested with `node:test`) decide the button label, the summary line and the initial opponent. `ChoiceGroup.jsx` renders a `fieldset` of selectable cards (hidden radios). `NewMatchPanel.jsx` holds mode/opponent/nickname state and does the two POSTs. `Sfide.jsx` owns the chosen deck (lifted state), so incoming challenges are accepted with the panel's deck.

**Tech Stack:** React 19, React Router 7, plain BEM CSS with tokens from `src/styles/variables.css`, `node --test` for pure logic.

**Spec:** `docs/superpowers/specs/2026-12-07-sfide-nuova-partita-design.md`

## Global Constraints

- No backend changes of any kind (no files, no scripts). Endpoints in use: `GET /me/decks`, `POST /matches/quick {deckId, mode}`, `POST /matches {opponentNickname, deckId, mode}`, `GET /matches/incoming|outgoing|history`, `POST /matches/{id}/accept {deckId}|decline|cancel`.
- Keep the existing error messages (`quickMatchErrorMessage`, `challengeErrorMessage`) and the 10 s incoming poll.
- Nickname: 3–20 characters, trimmed before sending.
- `?avversario=<nick>` preselects "Sfida un amico" with the nickname filled in.
- With no decks, show only the invitation to create one (link to `/mazzi/nuovo`, use `NEW_DECK_ID` from `mazzi/deckRules.js`).
- Files use CRLF line endings and must pass `npx prettier --check`, `npm run lint`, `npm run build`.
- Italian UI copy. Do not commit unless the user asks.

## Review Focus

1. **Nickname with only spaces:** the "Invia sfida" button must not send it (trimmed length < 3 → button disabled). Covered in Task 1 (`canSubmit`).
2. **Request in flight:** while busy, all choices and the button are disabled, so a double click does not start two matches. Checked in Task 3 browser step.
3. **Deck list changes (decks load after first render, or the chosen deck disappears):** fall back to the first deck. Covered in Task 1 (`resolveDeckId`).
4. **Accepting a challenge with no decks:** the Accetta button is disabled with a hint. Checked in Task 3.
5. **Prefilled `?avversario=` with an invalid value (e.g. 1 character):** the field shows it, and the button stays disabled until it is valid. Covered in Task 1.

---

### Task 1: Pure helpers

**Files:**

- Create: `src/app/routes/sfide/newMatch.js`
- Create: `src/app/routes/sfide/newMatch.test.js`

**Interfaces:**

- Produces:
  - `OPPONENT = { RANDOM: 'RANDOM', FRIEND: 'FRIEND' }`
  - `initialOpponent(prefill: string) => 'RANDOM'|'FRIEND'` (FRIEND when `prefill.trim()` is non-empty)
  - `resolveDeckId(decks: {id:number}[]|null, chosen: string) => string` (chosen if present in decks, else first deck id as string, else `''`)
  - `canSubmit({ deckId: string, opponent, nickname: string }) => boolean`
  - `submitLabel(opponent, busy: boolean) => string`: RANDOM → `'Gioca ora'` / `'Ricerca avversario…'`; FRIEND → `'Invia sfida'` / `'Invio in corso…'`
  - `summary({ deckName: string, modeLabel: string, opponent, nickname: string }) => string`: `'Mazzo X · Base · avversario casuale'` or `'Mazzo X · Avanzata · contro @nick'` (`@…` only if nickname trimmed is non-empty, else `'contro un amico'`)

- [ ] **Step 1: Write the failing tests** (`node:test` + `node:assert/strict`), one test per function with these assertions:

```js
assert.equal(initialOpponent(''), 'RANDOM');
assert.equal(initialOpponent('  '), 'RANDOM');
assert.equal(initialOpponent('luca'), 'FRIEND');
const decks = [{ id: 4 }, { id: 9 }];
assert.equal(resolveDeckId(null, ''), '');
assert.equal(resolveDeckId([], '4'), '');
assert.equal(resolveDeckId(decks, ''), '4');
assert.equal(resolveDeckId(decks, '9'), '9');
assert.equal(resolveDeckId(decks, '7'), '4');
assert.equal(canSubmit({ deckId: '', opponent: 'RANDOM', nickname: '' }), false);
assert.equal(canSubmit({ deckId: '4', opponent: 'RANDOM', nickname: '' }), true);
assert.equal(canSubmit({ deckId: '4', opponent: 'FRIEND', nickname: '   ab ' }), false);
assert.equal(canSubmit({ deckId: '4', opponent: 'FRIEND', nickname: ' abc ' }), true);
assert.equal(canSubmit({ deckId: '4', opponent: 'FRIEND', nickname: 'a'.repeat(21) }), false);
assert.equal(submitLabel('RANDOM', false), 'Gioca ora');
assert.equal(submitLabel('FRIEND', true), 'Invio in corso…');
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
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the functions above in `newMatch.js` (no React, no imports that use `import.meta.env`).
- [ ] **Step 4: Run** `npm test` — Expected: all tests PASS.

### Task 2: ChoiceGroup and NewMatchPanel

**Files:**

- Create: `src/app/routes/sfide/ChoiceGroup.jsx`
- Create: `src/app/routes/sfide/NewMatchPanel.jsx`
- Modify: `src/app/routes/Sfide.css` (replace `.sfide-quick*`, `.sfide-mode*`, `.sfide-form`, `.sfide-field` rules used only by the old forms)

**Interfaces:**

- Consumes: Task 1 helpers; `api`, `ApiError` from `services/api.js`; `Icon`.
- Produces:
  - `ChoiceGroup({ step: number, legend: string, name: string, options: {value, label, hint?, icon?}[], value, onChange, disabled, columns?: 'auto'|2 })` — `<fieldset className="choice-group">` with a numbered `<legend>` and `<label className="choice-card">` items wrapping hidden radios; selected card shows a check and accent border; `:has(input:focus-visible)` outline.
  - `NewMatchPanel({ decks, deckId: string, onDeckChange(id: string), initialNickname: string, onChallengeSent() })`

Panel layout (section `.sfide-new`, `aria-labelledby`, accent border, header "Nuova partita" + one-line hint):

1. Deck `ChoiceGroup` — option label `deck.name`, hint `` `${deck.cardCount} carte` ``.
2. Mode `ChoiceGroup` columns 2 — reuse current `MODE_OPTIONS` copy.
3. Opponent `ChoiceGroup` columns 2 — "Casuale" (hint "Il server trova un avversario e la partita parte subito") and "Sfida un amico" (hint "Invia la sfida e aspetta che accetti"); when FRIEND, a labelled nickname input (`minLength 3`, `maxLength 20`, autofocus on switch).
4. Footer: `summary(...)` text + large button `submitLabel(...)`, disabled when `busy || !canSubmit(...)`.
   - RANDOM: `POST /matches/quick` then `navigate('/partita?match=' + id)`.
   - FRIEND: `POST /matches`, clear nickname, success status "Sfida inviata a @nick. La trovi tra le sfide inviate.", call `onChallengeSent()`.
   - Errors in a `role="alert"` paragraph; success in `role="status"`.
     States: `decks === null` → "Caricamento dei mazzi…"; `decks.length === 0` → empty box with link "Crea il tuo primo mazzo" to `/mazzi/${NEW_DECK_ID}` and nothing else.
     Mobile-first: cards stack in one column, 2 columns from 30rem for mode/opponent, deck grid `repeat(auto-fill, minmax(12rem, 1fr))`.

- [ ] **Step 1:** Implement `ChoiceGroup.jsx` and its CSS.
- [ ] **Step 2:** Implement `NewMatchPanel.jsx` and its CSS, moving `quickMatchErrorMessage`/`challengeErrorMessage` from `Sfide.jsx` into it.
- [ ] **Step 3: Run** `npm run lint` — Expected: no errors.

### Task 3: Page layout in Sfide.jsx

**Files:**

- Modify: `src/app/routes/Sfide.jsx`
- Modify: `src/app/routes/Sfide.css`

**Interfaces:**

- Consumes: `NewMatchPanel`, `resolveDeckId`.

Changes:

- State `chosenDeck` in `Sfide`; `deckId = resolveDeckId(decks, chosenDeck)`; pass to `NewMatchPanel` and to incoming rows.
- Order: header (`h1` "Sfide" + subtitle "Scegli mazzo, modalità e avversario: la partita parte da qui."), alerts, `NewMatchPanel`, "Sfide ricevute" with count badge in the title when > 0 and highlighted rows, then `.sfide-lists` grid (Sfide inviate + Storico side by side from 64rem), then `DailyChallengesPreview`.
- `IncomingRow`: remove the per-row select; show "Giocherai con: <deck name>" and Accetta/Rifiuta; Accetta disabled with hint "Crea un mazzo per accettare" when there is no deck.
- Remove `QuickMatch`, `ChallengeForm`, `ModeFieldset`, `defaultDeckValue` and their now unused CSS.

- [ ] **Step 1:** Apply the changes.
- [ ] **Step 2: Run** `npm test && npm run lint && npm run build` and `npx prettier --check src/app/routes` — Expected: all pass; CRLF on every touched file.
- [ ] **Step 3: Browser check** (Playwright, mocked `localhost:8080/api/*` with OPTIONS 204 and a fake token), at 1280px and 390px:
  - with 3 decks, 2 incoming, 1 outgoing, history: panel on top, defaults Deck 1 · Base · Casuale, button "Gioca ora";
  - switch to "Sfida un amico": input appears, button "Invia sfida" disabled until 3 chars;
  - `/app/sfide?avversario=luca` → FRIEND preselected with "luca";
  - quick match mock returns `{id: 7}` → navigates to `/app/partita?match=7`; mock 409 → error message shown;
  - with 0 decks: only the create-deck invitation; Accetta disabled.
  - Delete screenshots and mocks afterwards.
