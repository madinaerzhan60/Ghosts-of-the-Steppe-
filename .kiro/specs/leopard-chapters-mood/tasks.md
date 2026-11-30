# Implementation Plan

- [ ] 1. Flow
  - [x] 1.1 Add phase `title` to `roomFlow.ts`; update transitions (R1.1 to R1.6)
  - [x] 1.2 Update `tests/roomFlow.test.ts` (R6.4)
  - [x] 1.3 `DecisionRoom.tsx`: season index for `title`, hide cards/Continue during `title` (R1.4, R1.7)

- [ ] 2. Timeline and mood logic (pure, tested first)
  - [x] 2.1 `src/room/chapterTimeline.ts` (R2.5, R2.6, R3.1, R3.3)
  - [x] 2.2 `src/room/skyMood.ts` with `hexToRgb`, `moodFromLeopard`, `skyColors` (R4.1 to R4.6)
  - [x] 2.3 Tests: `chapterTimeline.test.ts`, `skyMood.test.ts` (it includes the easing tests) (R6.1 to R6.5)

- [ ] 3. Chapter title in 3D
  - [x] 3.1 `ChapterTitle.tsx`: particles from `drawTextCanvas` (sampling loop duplicated, opening untouched), leopard color, cached geometry, `TITLE_POINTS` cap (R2.1 to R2.3, R2.8, R2.10, R2.11)
  - [x] 3.2 `ChapterTitleFade.tsx` for reduced motion (R3.1, R3.2)
  - [x] 3.3 `chapterLive.ts` and the director timer, cleanup on restart/unmount (R2.12)
  - [ ] 3.4 `LAYOUT.title` in `slopeShape.ts` is set ({ x -0.8, y 6.5, z -14, width 11 }, computed from the camera); still to tune by eye in the browser (R2.4)
  - [x] 3.5 Skip: Escape and the Skip control, 0.6 s dissolve (R1.8)
  - [x] 3.6 Screen reader announcement (R1.9)

- [ ] 4. Sky mood
  - [x] 4.1 `skyLive.ts`; damp in `RoomDirector` at rate 1.0 (R4.7, R4.8)
  - [x] 4.2 `SkyGradient.tsx`: optional `live` prop, in-place uniform updates, skip when unchanged (R4.12, R4.14)
  - [x] 4.3 `RoomScene.tsx` passes `skyLive`; reset to 0 on unmount and on restart (R4.10)
  - [x] 4.4 Confirm the opening world is unchanged (R4.12)

- [ ] 5. Checks
  - [x] 5.1 `npm test`, `npm run lint`, `npm run build`
  - [ ] 5.2 Manual pass (not done: needs a browser): normal, `?light=1`, reduced motion, sound off, protective vs harmful run (R5.1, R5.2)
  - [x] 5.3 Confirm no new colors and no `CREDITS.md` change are needed (R5.3)
