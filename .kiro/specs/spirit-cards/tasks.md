# Implementation Plan

- [ ] 0. Content
  - [x] 0.1 Add the sourced facts to `animals.json` (saiga, seal)
  - [x] 0.2 Fix `DESIGN_REFERENCE.md`: lamps are planned, counter is 2D for now

- [ ] 1. Pure card logic (tests first)
  - [ ] 1.1 `src/cards/wrapText.ts` and `pickFact.ts` (first fact only) (R2.6, R2.7, R6.1, R6.3)
  - [ ] 1.2 `src/cards/buildCard.ts` with `keeperLine`, `keptCards`, `keptCount` (R1.1, R1.2, R2.9, R5.1)
  - [ ] 1.3 `src/cards/cardLayout.ts` (R2.1, R2.5, R2.8)
  - [ ] 1.4 `src/cards/projectSilhouette.ts` (R3.2, R3.4)
  - [ ] 1.5 Tests: `cards.build`, `cards.facts`, `cards.text`, `cards.layout`, `cards.silhouette` (R7)

- [ ] 2. Silhouette source
  - [ ] 2.1 `silhouetteStore.ts`
  - [ ] 2.2 `CaseAnimal.tsx`: publish `projectSilhouette(samples, viewAxis)` when `samples` are built (R3.1 to R3.3, R3.5)

- [ ] 3. Drawing and download
  - [ ] 3.1 `drawCard.ts` with font loading, background, silhouette (dots by Light_Mode), frame, texts (R2)
  - [ ] 3.2 Orb fallback when no silhouette (R2.13)
  - [ ] 3.3 `downloadCard.ts` with the `toBlob` fallback (R4.3, R4.4)
  - [ ] 3.4 Tune layout numbers by looking at PNGs for all four animals, a long name, a long fact, no fact (R2.5, R2.8)

- [ ] 4. Screens
  - [ ] 4.1 `SpiritCardScreen.tsx` and `cards.css`: buttons, focus, Escape, alt text, fade (R4)
  - [ ] 4.2 `SpiritCounter.tsx` with live region and soft brighten (R5.1 to R5.5)
  - [ ] 4.3 `SpiritGallery.tsx`: four slots, lazy thumbnails, empty state, focus return (R5.6 to R5.11)
  - [ ] 4.4 `cardsStore.ts`: shown-once per animal, one overlay at a time (R1.3, R1.6)

- [ ] 5. Wiring
  - [ ] 5.1 `App.tsx`: overlay state, walk lock, hide the counter while overlays are open (R4.9, R5.2)
  - [ ] 5.2 `AwakePanel.tsx` facts animals: "Back to the hall" goes through `onFinish` (R1.4.3)
  - [ ] 5.3 `Ending.tsx` (snow leopard) and the tiger room exit use `onFinish` (R1.4.1, R1.4.2)
  - [ ] 5.4 Ignore hold-to-wake while an overlay is open

- [ ] 6. Checks
  - [ ] 6.1 `npm test`, `npm run lint`, `npm run build`
  - [ ] 6.2 Manual pass: all four cards, download on desktop and phone, Light mode, keyboard, screen reader, sound off
  - [ ] 6.3 Confirm no new colors and no `CREDITS.md` change are needed (R6.6)
