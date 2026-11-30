# Design Document

## Overview

A card is a pure data object plus a deterministic canvas drawing. The data side (`buildCard`, fact selection, text wrapping, layout, projection) is plain TypeScript with no DOM, so Node tests cover it. The drawing side takes those results and paints a 1080 x 1350 canvas. Two small React overlays (Card_Screen, Gallery) and one HUD button (Counter) sit on top of the existing hall UI.

```mermaid
flowchart TD
    CA["CaseAnimal (samples when woken)"] -->|publish| SS["silhouetteStore.ts"]
    SS -->|2D points| DC["drawCard.ts (canvas)"]
    AS["awakeStore: getPhase"] --> BC["buildCard.ts (pure)"]
    LA["loadAnimals() (sourced facts only)"] --> BC
    VN["visitorName (other spec)"] --> BC
    BC -->|Card_Data| DC
    FN["pickFact.ts + wrapText.ts"] --> BC
    CL["cardLayout.ts (pure)"] --> DC
    DC -->|HTMLCanvasElement| CS["SpiritCardScreen.tsx"]
    DC --> GL["SpiritGallery.tsx (thumbnails)"]
    CT["SpiritCounter.tsx"] -->|open| GL
    GL -->|open card| CS
    PN["AwakePanel / Ending / Tiger room exit"] -->|onFinish(animalId)| CS
    CS -->|download| DL["downloadCard.ts"]
```

## New files

| File | Kind | Purpose |
|---|---|---|
| `src/cards/buildCard.ts` | pure | `buildCard`, `keptCards`, `keptCount`, `keeperLine` |
| `src/cards/pickFact.ts` | pure | choose the fact (sourced, not TODO, fits) |
| `src/cards/wrapText.ts` | pure | greedy word wrap with an injected `measure` |
| `src/cards/cardLayout.ts` | pure | all rectangles and font sizes for both layouts |
| `src/cards/projectSilhouette.ts` | pure | 3D samples to 2D normalized points |
| `src/cards/silhouetteStore.ts` | module state | animalId to 2D points, set by `CaseAnimal` |
| `src/cards/drawCard.ts` | canvas | `drawCard(card, opts): HTMLCanvasElement` |
| `src/cards/downloadCard.ts` | DOM | PNG download with fallback |
| `src/cards/cardsStore.ts` | module state | animals whose card was already shown automatically (first keep only), current overlay |
| `src/cards/SpiritCardScreen.tsx` | React | the Card_Screen |
| `src/cards/SpiritGallery.tsx` | React | the Gallery |
| `src/cards/SpiritCounter.tsx` | React | the Counter |
| `src/cards/cards.css` | CSS | overlay, counter, gallery |

Content change: `src/content/animals.json` gets the sourced facts listed in `requirements.md` (saiga, Caspian seal). `DESIGN_REFERENCE.md` row "Visible progress" now says the lamps are planned.

Edits to existing files: `CaseAnimal.tsx` (publish the projection), `App.tsx` (mount overlays, lock walking), `AwakePanel.tsx` and `Ending.tsx` (call `onFinish`), `Room`/tiger exit (same).

## Data

```ts
export type CardFact = { text: string; source: string; year: number }
export type CardData = {
  animalId: string
  name: string            // animals.json name.en
  color: string           // animals.json color
  fact: CardFact | null
  keeper: string          // 'Kept by Aigerim' | 'Kept by a visitor'
}

export function buildCard(animalId: string, phase: CasePhase, name: string | null, opts?: { animals?: Animal[]; measure?: Measure }): CardData | null
export function keptCards(phases: Record<string, CasePhase>, name: string | null): CardData[]   // CASES order
export function keptCount(phases): number
export function keeperLine(name: unknown): string
```
- `buildCard` returns `null` unless `phase === 'ghost'`. It looks up the animal by id in `loadAnimals()` (or `opts.animals` in tests), picks the fact, and builds the keeper line.
- `keptCards` walks `CASES`, maps each `case.animal` to its phase through `getPhase`-like lookup (the phases record is passed in, so tests need no store), and keeps non-null results.
- `keeperLine(name)`: `sanitizeName(name)` (from `src/visitor/sanitizeName.ts` of the other spec; a local copy of the same rule if that is not built yet) then `Kept by ${n}` or `Kept by a visitor`.

### `pickFact`

```ts
export function pickFact(facts: Fact[], fits: (text: string) => boolean): CardFact | null
```
Looks only at `facts[0]`. Returns `null` when its `source` is not a string with an `http(s):` URL (parsed in `try/catch`), when `text.en` is blank or starts with `TODO` after trimming, or when `fits(text)` is false. Otherwise returns it with its original text. No shortening, and no fall-through to `facts[1]`.

`fits` is `wrapText(text, 860, measure30).length <= 5` where `measure30` measures at the minimum size. The drawing then tries font sizes 36, 34, 32, 30 and takes the largest that fits in 5 lines.

### `wrapText`

```ts
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[]
```
Splits on whitespace, fills lines greedily, never splits a word, puts an over-long word alone on its line. `lines.join(' ')` equals the whitespace-normalized input.

### `cardLayout`

```ts
export const CARD_W = 1080, CARD_H = 1350
export type Rect = { x: number; y: number; w: number; h: number }
export function cardLayout(hasFact: boolean): {
  frame: Rect
  silhouette: Rect
  name: { x: number; baseline: number; maxWidth: number; size: number; minSize: number }
  fact: Rect | null
  source: { x: number; baseline: number } | null
  keeper: { x: number; baseline: number }
  brand: { x: number; baseline: number }
}
```
Values (hasFact = true): frame inset 36; silhouette 90, 110, 900 x 590; name baseline 810 at 104 px; divider at 850; fact block 110, 890, 860 x 250 (5 lines of 48); source baseline 1175; keeper baseline 1225 at 44 px; brand baseline 1290 at 38 px, all centered at x = 540.
With no fact: silhouette 90, 110, 900 x 800; name baseline 1030; no fact, no source; keeper baseline 1150; brand 1290.
Final numbers are tuned when the first PNG is looked at (task 6.3); the tests only check the invariants (inside the card, no overlap, taller silhouette without fact).

### `projectSilhouette`

```ts
export function projectSilhouette(samples: Float32Array, viewAxis: {x:number; z:number}): Float32Array  // x,y pairs in [-0.5, 0.5]
```
`x = p.x * axis.x + p.z * axis.z`, `y = p.y`. Drops non-finite points. Computes min/max, scales by `1 / max(width, height)` so the longer side is 1, centers the box on the origin. Empty or degenerate input returns an empty array. `CaseAnimal` calls it when `samples` is built and stores the result with `silhouetteStore.set(animal, points)`. The `viewAxis` prop is already passed to `CaseAnimal`.

## Drawing (`drawCard.ts`)

```ts
export function drawCard(card: CardData, opts: { dots: number; seed?: number }): HTMLCanvasElement
```
Order, all on a 1080 x 1350 canvas:
1. Background gradient (`skyTop` 0, `skyMid` 0.45, `skyHorizon` glow ellipse at 0.72, `background` at 1). Stars: 90 seeded dots, 0.5 to 1.5 px, `snow`, alpha 0.15 to 0.5, upper 60%.
2. Floor glow under the silhouette: radial gradient in the animal color, alpha 0.25.
3. Silhouette: for each stored point, draw a dot (radius 1.2 to 2.6 px, seeded) with `globalCompositeOperation = 'lighter'`, animal color, alpha 0.35 to 0.9, plus an under-layer of 30% of the dots at radius 6 and alpha 0.06 for glow. Dots are taken by repeating the stored points with a small seeded jitter until `opts.dots` is reached (the hall samples more points than we draw, so we draw a random subset). Fallback: a radial orb.
4. Frame: 2 px line in the animal color at alpha 0.55, radius 28, with `shadowBlur` 24.
5. Name: Forum, shrink-to-fit, animal color, `shadowBlur` 28.
6. Divider: 1 px line in the animal color, alpha 0.4, 160 px wide, centered.
7. Fact and source (if present): Golos Text lines in `palette.lamp`; source in PT Mono, `palette.uki`.
8. Keeper line in Forum, animal color. Brand "Ghosts of the Steppe" in Forum, `palette.uki`, letter spacing via `ctx.letterSpacing` where supported.

`drawCard` is `async` only for font loading: `await loadCardFonts()` (one `Promise.all` of three `document.fonts.load` calls, errors caught) before drawing. Random numbers come from `seededRandom(hash(animalId))` so output is the same each time.

Memory: one canvas per call; the screen keeps the current one, the gallery keeps thumbnails (270 x 338) in a `Map` and drops the full-size canvas after scaling.

## Download (`downloadCard.ts`)

```ts
export async function downloadCard(canvas: HTMLCanvasElement, animalId: string): Promise<boolean>
```
`toBlob('image/png')` wrapped in a promise; on `null` or throw returns `false` (the screen shows the fallback line and the `<img>`). On success: `URL.createObjectURL`, `<a download>`, `click()`, `setTimeout(revoke, 1000)`. Returns `true`.

## UI

### `SpiritCardScreen.tsx`
Props: `{ animalId: string; fromGallery: boolean; onBack: () => void }`. Draws the card in an effect (cancel flag on unmount), shows the canvas as an `<img src=canvas.toDataURL()>` only in the fallback case, otherwise the canvas element itself with CSS `max-width: min(90vw, calc(80vh * 0.8))`, `aspect-ratio: 4 / 5`. Buttons: "Download card" (primary, focused), "Back to the hall". Escape calls `onBack`. A visually hidden `role="status"` announces the save error.

### `SpiritGallery.tsx`
Reads `keptCards(...)` and `CASES`. Grid of four slots (2 x 2). Awakened slot: a `<button>` with the thumbnail canvas and the name in the animal's color border. Others: a `<div>` in `palette.stone` tint with "Still stone". Close button and Escape.

### `SpiritCounter.tsx`
`useSyncExternalStore` over the awake store (`subscribeAwake`) to compute `keptCount`. Text "N of 4 spirits kept". The existing store publishes only on `publish()`, which already runs when phases change. Brightens through a CSS class with the newest animal's color as `--animal`.

### Wiring in `App.tsx`
```ts
const [card, setCard] = useState<{ animalId: string; fromGallery: boolean } | null>(null)
const [galleryOpen, setGalleryOpen] = useState(false)
setWalkLocked(awakening.active !== null || roomOpen || card !== null || galleryOpen)
```
`onFinish(animalId)`: if the card for this animal was not shown yet (`cardsStore.shown`), mark it, `setCard`, and call `leaveAwake` when the card is closed. Otherwise (a revisit) call `leaveAwake` directly; the card opens only from the Gallery. The Counter hides when `awakening.active || roomOpen || card || galleryOpen`.

`AwakePanel`'s `onBack` prop is already `leaveAwake`; App passes `() => onFinish(animalId)` instead. `Ending.onBack` is wrapped the same way. The hold-to-wake input is ignored while an overlay is open (it already ignores input while `awake.active`; add the overlay check).

## Correctness properties

1. **Only awakened**: for all animals and phases, `buildCard(...) !== null` iff `phase === 'ghost'`.
2. **Count**: `keptCount` equals the number of animals in `ghost`, is between 0 and 4, and equals `keptCards(...).length`.
3. **Source on every fact**: any non-null `card.fact` has `source` parsing as an `http(s)` URL, and `card.fact.text` equals a `facts[i].text.en` of that animal unchanged.
4. **No TODO**: `card.fact.text` never starts with `TODO`.
5. **Wrap**: `wrapText(t, w, m).join(' ')` equals `t` with whitespace normalized; every multi-word line has `m(line) <= w`.
6. **Layout**: all rectangles inside the card and pairwise disjoint (both layouts).
7. **Projection**: all output `|x|, |y| <= 0.5`; the longer side spans exactly 1 for non-degenerate input; the output has no `NaN`.
8. **Keeper**: output starts with "Kept by " and never contains `<`, `>` or `&`.

## Error handling

- Font load failure: draw with fallback fonts.
- Silhouette missing: orb fallback.
- First fact unusable (not expected with the current data): no fact block.
- `toBlob` failure: message and `<img>` fallback.
- `localStorage` is not used by this feature.
- Name missing or invalid: "Kept by a visitor".
- The room is closed while the card is drawing: effect cleanup cancels the draw.
- Two overlays requested at once: `cardsStore` allows one (the later request is ignored).

## Testing strategy

Node test runner, no DOM. New files:
- `tests/cards.build.test.ts`: properties 1, 2 (with `awakeStore` and `resetAwake`, as in `tests/awaken.test.ts`), all animals x all phases, unknown id.
- `tests/cards.facts.test.ts`: properties 3 and 4 using the real `loadAnimals()` (all four animals have a first fact that is used) and a fake list with missing, blank, `ftp:`, `javascript:` and `TODO` first facts (all give `null`, no fall-through).
- `tests/cards.text.test.ts`: `wrapText`, `pickFact` fit logic with a fake measure (`s => s.length * 18`), `keeperLine`.
- `tests/cards.layout.test.ts`: properties 6 and the size constants.
- `tests/cards.silhouette.test.ts`: property 7, seeded random clouds.

Manual: look at all four PNGs (name lengths, a long fact, no fact); download in Chrome, Safari and on a phone; the fallback path (force `toBlob` null); Light mode; keyboard only through Card_Screen and Gallery; screen reader reads the alt text; sound off (nothing depends on sound).
