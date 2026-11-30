# Catalogo: carte composte dai layer

## Intent

Show the cards on the catalogue page (`catalogo.html`) as finished cards made by stacking the
layer images in `public/images/cards/` (rarity frame, faction emblem, class emblem, fighter
illustration), instead of the CSS-drawn `FighterCard`.

## Goals

- Every card in the catalogue is shown with its rarity frame, its faction and class emblems, the
  name in the banner and ATK / DEF / VEL / CRT values in the frame's stat boxes.
- The faction filter keeps working as it does today.

## Non-goals

- `FighterCard` and every other screen that uses it (collection, decks, pack opening, battle,
  results) stay unchanged.
- No changes to the backend, and the layer files keep their current names.
- No detail view or click behaviour on catalogue cards.
- No frame for Effect cards, because the catalogue has none and no frame art exists for them.

## Anti-goals

- A blank card, whether the art is missing or a name doesn't match a file.
- Card text that screen readers can't reach, which happens if text is baked into an image.

## Approaches

1. **Stacked layers in HTML/CSS (chosen).** The illustration sits under a transparent frame,
   with `<img>` emblems in their slots and real text over the banner and stat boxes. Sizes use
   `cqi` units so the card scales with its width, as `FighterCard` does.
2. Canvas compositing. Rejected because text drawn on a canvas is invisible to screen readers and
   can't be selected or translated, and it needs extra code to wait for images to load.
3. Pre-rendered images at build time. Rejected because stats come live from the backend, so the
   images would have to be regenerated on every change, and it needs new image tooling.

## Decided

- Scope is the catalogue only: a new component, used only by `src/pages/catalogo.jsx`.
- Illustration source: the local file in `illustrazioni/` first, then the backend
  `/api/cards/{code}/image` (the existing `fighter.image`) if the local file fails to load.
- Layout: the faction emblem goes in the round slot top-left and the class emblem in the slanted
  box top-right. The name goes in the top banner. The illustration fills the central window. Stat
  values go in the four boxes (the frame prints ATK, SPD, DEF and CRT; SPD shows the VEL value).

## Mapping (in code, files are not renamed)

| Backend faction | Emblem (`fazioni/`)  | Illustration folder (`illustrazioni/`) |
| --------------- | -------------------- | -------------------------------------- |
| Africana        | `africana.webp`      | `africane`                             |
| Eurasiatica     | `euroasiatica.webp`  | `euroasiatiche`                        |
| Euroatlantica   | `euroatlantica.webp` | `euroatlantiche`                       |
| Indo-Pacifica   | `indopacifica.webp`  | `indopacifiche`                        |
| Panamericana    | `indoamericana.webp` | `panamericane`                         |

- Frame: `cornici/layout-<rarity>.webp`. An unknown rarity uses `comune`.
- Class: `classi/<class in lowercase>.webp` (Combattenti, Assassini, Specialisti, Colossi,
  Sentinelle).
- Illustration: `illustrazioni/<folder>/<Name> 1.webp`, or `<Name>(Leggendaria) 1.webp` for
  legendary cards. The path is URL-encoded, and accented names need care with Unicode
  normalization.

## Accessibility

The card is an `<article>` with an `<h3>` name. The stats are a `<dl>` using `<abbr>` titles
(Attacco, Difesa, Velocità, Critico). The emblems carry the faction and class names as alt text,
and the frame and illustration are decorative (`alt=""`).

## Left to the builder

- Exact slot positions and percentages, measured on the frame images.
- How long names shrink to fit the banner.
- If the frame window is white instead of transparent, cut it out with a CSS mask.
- Whether the grid's minimum column width needs adjusting for the frame's aspect ratio.
- Checking all 80 cards in the browser and listing any that fall back to the backend image.
