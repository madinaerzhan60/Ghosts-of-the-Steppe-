# Implementation Plan

- [ ] 1. Name logic (pure, tested first)
  - [ ] 1.1 Create `src/visitor/sanitizeName.ts` (R2.1 to R2.5)
  - [ ] 1.2 Create `src/visitor/fillName.ts` (R4.5, R4.6)
  - [ ] 1.3 Create `src/visitor/visitorName.ts` with injectable storage and `try/catch` (R2.7 to R2.9)
  - [ ] 1.4 Write `tests/sanitizeName.test.ts`, `tests/fillName.test.ts`, `tests/visitorName.test.ts` (R8.1 to R8.3)

- [ ] 2. Name prompt at the doors
  - [ ] 2.1 Add `ask`, `follow`, `hold` entries to `src/content/script.en.json` and `src/content/script.ts`
  - [ ] 2.2 Add stage `ask` between `speak` and `fly` in `openingStore.ts`; change the last welcome step in `useWelcomeDialogue.ts` to `advanceStage('ask')`
  - [ ] 2.3 Build `NamePrompt.tsx` and `namePrompt.css` (Forum input, glowing underline, "Enter", "Stay nameless", slow fade, pre-fill) (R1)
  - [ ] 2.4 Make `walkInput.ts` ignore inputs and the `ask` stage (R1.8)
  - [ ] 2.5 Show the follow line `fillName(SCRIPT.follow.text, name)` as a subtitle when `fly` starts (R3)

- [ ] 3. Hold model (pure, tested)
  - [ ] 3.1 Create `src/awaken/holdModel.ts` (`stepHold`, constants) (R5.2 to R5.5, R5.14)
  - [ ] 3.2 Write `tests/hold.test.ts` for bounds, boundary 1.6 vs 1.59, release never wakes, once-only (R8.4)

- [ ] 4. Hold store and wiring
  - [ ] 4.1 Create `src/awaken/holdStore.ts` (single held case, per-case progress, `tickHold`, `cancelAllHolds`) (R5.10, R5.11)
  - [ ] 4.2 Call `tickHold(dt, wakeCase)` from the awake director frame loop
  - [ ] 4.3 `DisplayCase.tsx`: stone cases use pointer down/up/out/cancel and window blur; awake cases keep click-to-visit (R5.1, R5.7, R5.9, R5.12)
  - [ ] 4.4 `WakeButton.tsx`: Space/Enter hold with `!e.repeat`, keyup and blur release, progressbar role, new label (R5.8, R6.8)
  - [ ] 4.5 `caseProgress.ts`: stone case shows `cracks = holdProgress` (R5.6)
  - [ ] 4.6 `timeline.ts`: remove the crack step, update header comment and `tests/awaken.test.ts` (R5.13, R8.5)

- [ ] 5. Names in animal lines
  - [ ] 5.1 `wake.ts`: `fillName(raw, getVisitorName())`, empty gives no line (R4.1, R4.7)
  - [ ] 5.2 `animals.json`: snow leopard `wakeLine.en` = "{name}... you came for me." (R4.2)

- [ ] 6. Feedback
  - [ ] 6.1 `holdTone.ts` rising tone, silent when sound is off (R6.4 to R6.6)
  - [ ] 6.2 `HoldHint.tsx` "Press and hold the glass" (R6.1 to R6.3)
  - [ ] 6.3 Floor light brightens with progress in the animal's color (R6.7)
  - [ ] 6.4 Reduced motion check (R6.9)

- [ ] 7. Copy and checks
  - [ ] 7.1 Update "Touch the glass..." lines after owner approval (R7.5)
  - [ ] 7.2 Run `npm test`, `npm run lint`, `npm run build`
  - [ ] 7.3 Manual pass: mouse, touch, keyboard, sound off/on, light mode
