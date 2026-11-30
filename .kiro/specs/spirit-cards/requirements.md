# Requirements Document

## Introduction

Every animal the visitor wakes gives back a collectible **spirit card**: a portrait of the animal as particles in its own color, its name, one real fact with its source, who kept it, and the museum's name. The card is drawn to a 1080 x 1350 canvas and can be saved as a PNG. The hall shows a small counter "N of 6 spirits kept" that opens a gallery of the cards.

This implements the "Collect and share" and "Visible progress" rows of `DESIGN_REFERENCE.md` section 3 (pattern only: no layout, wording or art from the reference). Sharing and link copying are out of scope; only download is requested.

English only. The feature follows `.kiro/steering/look.md`, `three.md` and `facts.md`.

Integration points: `src/awaken/awakeStore.ts` (`getPhase`, `awake.phases`), `src/awaken/AwakePanel.tsx` (facts panel and "Back to the hall"), `src/room/Ending.tsx` (leopard room exit, `onBack`), the tiger room (spec `tiger-room`, `onExit`), `src/App.tsx` (overlays, `setWalkLocked`), `src/scene/CaseAnimal.tsx` (already samples each woken animal's surface into `samples`), `src/awaken/animalInfo.ts`, `src/content/loadAnimals.ts`, `src/content/animals.json`, `src/scene/layout.ts` (`CASES`, four cases), `src/theme/palette.ts`, `src/ui/SoundButton.tsx` and `soundButton.css` (HUD style), `src/config/quality.ts`.

The visitor name comes from the spec `personal-hold-to-wake` (`getVisitorName()`). If that feature is not built yet, the card uses "Kept by a visitor" and the rest works unchanged.

### Content gaps and findings (nothing is invented)

| Finding | Effect on this feature |
|---|---|
| Caspian seal and saiga had `facts: []`. | **Resolved.** The product owner supplied sourced facts (see the list below). They are added to `animals.json` as part of this spec's first task. |
| The oil lamps above the far door do not exist (the code has only ceiling spots over each case and lanterns outside). | **Resolved.** The lamps are planned, not built, and are out of scope. The hall shows a 2D counter "N of 6 spirits kept". `DESIGN_REFERENCE.md` is corrected ("Planned", not "Already ours"). |
| Each card uses the animal's first fact (`facts[0]`), as decided by the product owner. | The snow leopard's and tiger's first facts are already in the file. |
| The snow leopard's fact and the tiger's facts may still evolve; some `wakeLine`s and facts may be `TODO:`. | A fact whose text starts with `TODO` is never put on a card, in dev or production. |
| The tiger story room is a separate spec and has no "Back" yet. | The card is reached from the tiger room's exit once it exists; until then from the tiger's panel. |

### Facts added to `animals.json` (supplied by the product owner, English)

| Animal | Year field | Text | Source |
|---|---|---|---|
| saiga | 2024 | In the early 2000s the saiga was listed as critically endangered. In 2024 the people who saved it won the Earthshot Prize. | https://astanatimes.com/?p=102616 |
| caspian-seal | 2024 | The Caspian seal lives only in the Caspian Sea. In autumn 2024, almost 2,000 dead seals were found on the coast of Mangystau. | https://caspianpost.com/kazakhstan/kazakhstan-to-establish-nature-reserve-for-caspian-seal-conservation |

The `year` field is taken from the year the text itself names. The text is used word for word.

## Glossary

- **Spirit_Card**: The data and the picture for one awakened animal.
- **Card_Data**: `{ animalId, name, color, fact | null, keeper }`. `fact` is `{ text, source, year }`.
- **Awakened**: A case whose phase is `ghost` (`getPhase(caseId) === 'ghost'`). A case that is `stone` or still `waking` is not awakened.
- **Keeper_Line**: "Kept by {name}" or "Kept by a visitor".
- **Card_Image**: The 1080 x 1350 canvas.
- **Silhouette**: The animal drawn from its sampled surface points, projected to 2D, as particles.
- **Card_Screen**: The full-screen overlay that shows one card with the two buttons.
- **Counter**: The HUD text "N of 4 spirits kept" (a button).
- **Gallery**: The overlay with one slot per animal, opened from the Counter.
- **Light_Mode**: `LIGHT_MODE` in `src/config/quality.ts`.

## Requirements

### Requirement 1: When a card is created

**User Story:** As a visitor, I want a card only for animals I woke myself, so that each card means something.

#### Acceptance Criteria

1. THE function `buildCard(animalId, phase, name)` SHALL return `Card_Data` only when the animal's case is Awakened (phase `ghost`), and `null` for `stone` and `waking`.
2. THE function SHALL return `null` for an unknown animal id.
3. THE game SHALL show the Card_Screen automatically the first time an animal is kept, that is, the first time the visitor leaves its room or fact panel after waking it. On every later visit to that animal (walking back to its case, opening its panel or room again), THE game SHALL NOT open the card automatically; the visitor opens it from the Gallery.
4. THE card flow for each animal SHALL be:
   1. Snow leopard: after the decision room's "Back to the hall" (`Ending.onBack`), THE Card_Screen opens, then the visitor goes to the hall.
   2. Turan tiger: after the tiger room exit (spec `tiger-room`), or, until that room exists, from the panel's "Back to the hall".
   3. Caspian seal, saiga: when the visitor presses "Back to the hall" on the facts panel.
5. IF the visitor closes the tab or leaves mid-awakening, THEN no card SHALL be created for a `waking` animal. `leaveAwake` already finishes the phase to `ghost`, and then the card is created on the way out.
6. THE Card_Screen SHALL not open while another overlay (awakening, room, gallery) is in front of it.

### Requirement 2: Card content

**User Story:** As a visitor, I want my card to carry the animal, a true fact and my name, so that I can keep it.

#### Acceptance Criteria

1. THE Card_Image SHALL be exactly 1080 x 1350 pixels, drawn on a canvas at device pixel ratio 1 (the PNG size does not depend on the screen).
2. THE Card_Image SHALL contain, top to bottom: the Silhouette, the animal's name, one fact with its source, the Keeper_Line, and the text "Ghosts of the Steppe".
3. THE background SHALL be a "blue hour" vertical gradient built only from `palette.ts`: `skyTop` at the top, `skyMid` in the middle, `skyHorizon` as a soft glow near the lower third, sinking into `background` at the bottom. It SHALL NOT be pure black or grey. Small stars MAY be drawn in `snow`/`moon` at low opacity (seeded, same every time).
4. THE Silhouette, the name, the frame line and the glow SHALL use the animal's own color from `animals.json` (`animalColor`). The Silhouette is drawn with additive blending, as soft dots (about 10,000; in Light_Mode about 5,000; always at most 20,000).
5. THE name SHALL be drawn in Forum, in the animal's color, with a soft glow. IF the name is wider than 860 px at 104 px, THEN the font size SHALL shrink until it fits, down to 64 px.
6. THE fact text SHALL be drawn in Golos Text in `palette.lamp`, wrapped to at most 5 lines in 860 px. THE source SHALL be drawn in PT Mono below it as "Source: {hostname}" taken from the fact's URL (for example `astanatimes.com`), in `palette.uki`.
7. THE fact SHALL be the animal's first fact (`facts[0]` after `loadAnimals()`). It is used only if it has a valid `http(s)` source, does not start with `TODO`, and fits in 5 lines at the minimum font size 30 px. Text SHALL NEVER be shortened, cut with "...", or reworded to fit. IF the first fact does not qualify, THEN the card has no fact block (the card never falls through to a second fact, so the card and the first fact shown elsewhere stay the same).
8. WHEN there is no fact block, THE Silhouette area SHALL grow into the free space and the name SHALL move down, so the card does not look empty.
9. THE Keeper_Line SHALL read "Kept by {name}" when a visitor name exists, and "Kept by a visitor" when it does not. THE name SHALL come from the sanitized visitor name (max 20 characters), drawn as plain text on the canvas (never as HTML).
10. THE text "Ghosts of the Steppe" SHALL be drawn in Forum at the bottom, in `palette.uki`.
11. THE card SHALL contain no numbers, dates or quotes other than those inside the fact text and its source host.
12. THE card SHALL be drawn only after Forum, Golos Text and PT Mono are loaded (`document.fonts.load`). IF loading fails, THEN the card SHALL be drawn with the fallback fonts and still be complete.
13. IF the Silhouette is not available (the model failed to load or no samples exist), THEN THE card SHALL draw a soft glowing orb in the animal's color in its place, and everything else SHALL work.
14. THE card SHALL be drawn the same way each time for the same inputs (seeded random, no clock).

### Requirement 3: Silhouette source

#### Acceptance Criteria

1. THE Silhouette SHALL come from the points `CaseAnimal` already samples from the fitted statue (`samples`), so no model is loaded or decoded a second time and no new model is added.
2. WHEN `samples` are built for a woken animal, THE app SHALL store a 2D projection of them in a small module (`silhouetteStore`): `x` along the statue's `viewAxis`, `y` up, normalized to fit a box of 1 by 1 with the aspect ratio kept, centered.
3. THE projection SHALL be computed once per animal per visit and kept in memory only.
4. THE projection SHALL be pure (arrays in, arrays out) so it can be tested in Node.
5. THE animal SHALL appear as the visitor saw it in the hall: head direction is not mirrored.

### Requirement 4: Card_Screen and buttons

**User Story:** As a visitor, I want to see my card and take it with me.

#### Acceptance Criteria

1. THE Card_Screen SHALL show the Card_Image scaled to fit the window (keeping 4:5), a button "Download card" and a button "Back to the hall".
2. THE Card_Screen SHALL fade in and out over at least 0.6 seconds, with no flash and no sound.
3. WHEN the visitor presses "Download card", THE app SHALL save the 1080 x 1350 PNG with the file name `ghosts-of-the-steppe-{animalId}.png`, using `canvas.toBlob`, an object URL and a temporary `<a download>`, and SHALL revoke the URL afterward.
4. IF `toBlob` returns `null` or throws, THEN THE Card_Screen SHALL show the line "Could not save the card. Press and hold the picture to save it." and the picture SHALL be an `<img>` so a long press works. The buttons SHALL keep working.
5. WHEN the visitor presses "Back to the hall" or Escape, THE Card_Screen SHALL close and the camera and walking SHALL return as `leaveAwake` does today. WHEN the Card_Screen was opened from the Gallery, "Back to the hall" SHALL close the Card_Screen and the Gallery.
6. THE first button on open SHALL receive focus. Tab SHALL stay inside the Card_Screen while it is open. THE overlay SHALL be `role="dialog"` with an accessible name (the animal's name).
7. THE picture SHALL have alt text: "Spirit card: {animal name}. {fact text} Source: {hostname}. {Keeper_Line}." (the fact part is omitted when there is none).
8. THE buttons SHALL use the existing `awake-button` look (Golos Text, palette, animal color).
9. THE walk input SHALL be locked while the Card_Screen is open.

### Requirement 5: Counter and gallery in the hall

**User Story:** As a visitor, I want to see how many spirits I have kept and look at their cards again.

#### Acceptance Criteria

1. THE Counter SHALL read "{N} of 4 spirits kept", where N is the number of Awakened cases and 4 is `CASES.length` (not a literal).
2. THE Counter SHALL be a 2D HUD element (the progress lamps are not built, so nothing is attached to the scene). It SHALL appear in the hall from the `hall` stage on, as a small PT Mono label with a thin border in the style of the sound button, at the top left of the screen, and SHALL hide while an awakening panel, a room or an overlay is open.
3. THE Counter SHALL be a real `<button>` with `aria-haspopup="dialog"`. Its text SHALL update when an animal becomes Awakened, and the change SHALL be announced politely (`aria-live="polite"`).
4. WHEN N changes, THE Counter SHALL brighten softly for about 1.5 seconds in the color of the newest animal. No flash and no movement.
5. WHEN the visitor activates the Counter, THE Gallery SHALL open (with the hold-to-wake and walk locks as in R4.9).
6. THE Gallery SHALL show four slots in the order of `CASES`. An Awakened animal's slot shows a thumbnail of its card (the Card_Image scaled down) with its name. An animal that is not Awakened shows a stone-colored (`palette.stone`) empty slot with the text "Still stone" and no name or picture, so nothing is spoiled.
7. WHEN no animal is Awakened, THE Gallery SHALL show the line "Wake an animal to keep its card."
8. WHEN the visitor activates a thumbnail, THE Card_Screen SHALL open for that animal.
9. THE Gallery SHALL close with a "Close" button and Escape and return focus to the Counter.
10. THE thumbnails SHALL be drawn lazily the first time the Gallery opens and cached per animal; the cache SHALL be invalidated when the visitor name changes.
11. THE Gallery SHALL be keyboard and screen reader usable: slots are buttons or list items with accessible names ("Snow leopard, kept" or "Locked, still stone").
12. THE kept cards SHALL live for the visit only, as the awakened state does (`awake.phases` is in memory). Nothing about cards SHALL be written to `localStorage`.

### Requirement 6: Facts, security and performance

#### Acceptance Criteria

1. THE source line on the PNG SHALL show the URL's hostname as "Source: {hostname}" (for example "Source: astanatimes.com"). On screen (Card_Screen) the full URL is available as a link under the picture. EVERY fact on a card SHALL come from `animals.json` through `loadAnimals()` (unsourced facts are already dropped) and SHALL carry a `source` that is a valid `http:` or `https:` URL. A card SHALL NOT be built from any other text source.
2. THE card SHALL show no fact that is not shown anywhere else in the app.
3. THE source host SHALL be read with `new URL(url).hostname` inside `try/catch`. IF the URL is invalid, THEN the fact is skipped (R2.7).
4. THE visitor name SHALL be drawn with `fillText` only and SHALL be passed through the sanitizer (`sanitizeName`) again before drawing.
5. THE card drawing SHALL not block the main thread for more than about 50 ms (about 10,000 small dots and a few text lines), and the Gallery SHALL draw one card per frame (`requestAnimationFrame`) rather than all at once.
6. THE feature SHALL add no model, sound, font or color. No `CREDITS.md` change is needed. The PNG contains only the existing fonts and palette.
7. ONE component per file for React and R3F parts.
8. WHERE Light_Mode is on, THE Silhouette SHALL use about 5,000 dots and the Gallery thumbnails SHALL be drawn at 270 x 338 directly instead of scaling the full image.

### Requirement 7: Tests

#### Acceptance Criteria

1. THE test suite SHALL show that **a card is created only for awakened animals**:
   1. For every animal in `animals.json` and every phase (`stone`, `waking`, `ghost`), `buildCard` returns data only for `ghost`.
   2. An unknown animal id returns `null`.
   3. With `awakeStore` (`startAwake`, `tickAwake`, `leaveAwake`, `resetAwake`): a fresh visit has no cards; a case that has started waking but not finished has none; after the wake finishes, exactly that animal has a card; other animals still have none.
   4. `keptCards()` returns only Awakened animals, in `CASES` order, and `keptCount()` equals its length, never above 4.
2. THE test suite SHALL show that **every card fact has a source URL**, and that **all four animals now have a card fact**:
   0. With the real `animals.json`, `buildCard(...).fact` is not `null` for all four animals, and equals the animal's `facts[0]`.
   1. For every animal, if `Card_Data.fact` is not `null`, then `fact.source` is a non-empty string that parses as `http:` or `https:`.
   2. A first fact without a source, with a blank source, or with a non-http source gives `fact: null`; the second fact is not used instead (use a fake animal list).
   3. A fact whose text starts with `TODO` (any case, leading spaces) is never selected.
   4. An animal with no facts (a fake list) gives `fact: null` and no error.
3. THE test suite SHALL cover fact fitting with an injected `measure` function (no canvas): a first fact that fits is chosen; a first fact that is too long gives `null` and the second is not used; no text is ever cut (the chosen text equals the original text). It SHALL also check that the source host of each real fact is shown as `hostname` only.
4. THE test suite SHALL cover `wrapText(text, maxWidth, measure)`: words are never split, lines are at most `maxWidth` (except one very long word, which stays alone on a line), and joining the lines with spaces gives the original text.
5. THE test suite SHALL cover `keeperLine(name)`: "Kept by Aigerim" for a name, "Kept by a visitor" for `null`, empty string, whitespace only, and non-string input; HTML in the name is removed by the sanitizer.
6. THE test suite SHALL cover `cardLayout(hasFact)`: all rectangles lie inside 1080 x 1350, none overlap, the silhouette box is taller when there is no fact, and the canvas size constants are 1080 and 1350.
7. THE test suite SHALL cover `projectSilhouette(points, viewAxis)`: output is within a 1 x 1 box, aspect ratio is kept, empty input gives an empty result, `NaN` points are dropped, and the result is deterministic.
8. THE tests SHALL be deterministic, need no DOM or WebGL, and run with `npm test` in the style of the existing tests.

## Open questions

1. Should "Kept by" also appear on the facts panel and the Gallery thumbnails? Proposed: only on the card.
2. Should cards survive a page reload? Proposed: no, because the awakened state does not either.
