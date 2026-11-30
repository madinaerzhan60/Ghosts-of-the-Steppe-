# Requirements Document

## Introduction

Two changes to the snow leopard room (`src/room/`), taken from the "Chapter title cards" and "Mood = color" rows of `DESIGN_REFERENCE.md` section 3. We copy the pattern only.

1. **Chapter titles.** Before each of the four seasons, a large title (SPRING, SUMMER, AUTUMN, WINTER) gathers out of particles in 3D above the slope, in the leopard's icy color, holds for 1.5 seconds, then dissolves.
2. **Sky mood.** After each choice, the sky gradient eases over 3 seconds toward a warmer violet-gold when the leopard's value (`decide(choices).leopard`) rises, and toward a colder blue when it falls. Nothing jumps.
3. **Reduced motion.** With `prefers-reduced-motion`, the titles fade in and out instead of gathering from particles.

English only. The feature follows `.kiro/steering/look.md`, `three.md` and `facts.md`.

Integration points: `src/room/roomFlow.ts` (phases), `src/room/DecisionRoom.tsx` (director, timers), `src/room/RoomScene.tsx`, `src/room/RoomDirector.tsx` (easing pattern), `src/room/decisions.ts` (`decide`), `src/sky/SkyGradient.tsx` (also used by `src/opening/OpeningWorld.tsx`), `src/opening/TitleParticles.tsx` and `src/opening/textCanvas.ts` (existing particle-title technique), `src/config/quality.ts` (`LIGHT_MODE`, `REDUCED_MOTION`), `src/content/room.en.json` (`decisions[i].season`).

### Conflicts with the steering rules (decision needed)

| Request | Rule | Proposed resolution |
|---|---|---|
| "colder grey-blue" sky for harmful choices | `look.md`: "Never flat black, never grey", "Do not introduce new colors without asking" | Use only palette blues: the cold end blends `skyTop`/`skyMid`/`skyHorizon` toward `ridgeNear` (`#22305a`) and `ridgeFar` (`#3d5a8a`). Colder and duller, but still blue-violet, never grey. |
| "warmer violet-gold" sky for protective choices | No new colors | Gold comes from `cityHaze` (`#ffc86b`) and `ghost` (`#f0b968`); violet from `skyMid` (`#3b2a6b`). |
| Title color "the leopard's icy color" | Animal color lives in `animals.json` | Read it through `animalColor('snow-leopard')` (`#9fe8ff`). No hard-coded hex. |

## Glossary

- **Season**: One of the four decisions: Spring, Summer, Autumn, Winter (`ROOM_TEXT.decisions[i].season`).
- **Chapter_Title**: The 3D title of a Season, drawn as particles in Forum.
- **Title_Phase**: The new flow phase `title`, shown before each Season's decision cards.
- **Gather**: Particles move from scattered positions into the letters.
- **Hold**: The letters stay formed (1.5 s).
- **Dissolve**: The letters drift apart and fade.
- **Title_Timeline**: `{ gather, dissolve }` values 0..1 plus the fade value for reduced motion.
- **Sky_Mood**: A number from -1 (coldest) to +1 (warmest) derived from `decide(choices).leopard`.
- **Mood_Live**: The Sky_Mood value currently drawn, eased toward the target.
- **Sky_Colors**: The three gradient colors the sky shader uses: top, middle, horizon.
- **Neutral_Sky**: The Sky_Colors at Sky_Mood 0: exactly `palette.skyTop`, `skyMid`, `skyHorizon`.
- **Reduced_Motion**: `REDUCED_MOTION` from `src/config/quality.ts`.
- **Light_Mode**: `LIGHT_MODE` from `src/config/quality.ts`.

## Requirements

### Requirement 1: A title phase before each season

**User Story:** As a visitor, I want each season to open with a title, so that the story feels like chapters.

#### Acceptance Criteria

1. THE flow SHALL gain a phase `title`. The order SHALL be: `prologue`, then for each season `title`, `choosing`, `reacting`, and then `epilogue`, `bridge`, `ending` as today.
2. WHEN the visitor continues from `prologue`, THE flow SHALL move to `title` (Spring). WHEN the visitor continues from `reacting` and fewer than 4 choices exist, THE flow SHALL move to `title` for the next season. WHEN 4 choices exist, THE flow SHALL move to `epilogue` as today.
3. WHEN the Title_Phase ends (action `advance`), THE flow SHALL move to `choosing`.
4. THE season shown SHALL be the one for `choices.length` (0 gives SPRING, 1 SUMMER, 2 AUTUMN, 3 WINTER).
5. THE flow SHALL ignore `choose` during `title` and ignore `continue` during `title`. A stray `advance` outside `title`, `epilogue` and `bridge` SHALL change nothing, as today.
6. `restart` SHALL return to `prologue` with no choices, as today.
7. THE decision cards, the progress label and the Continue button SHALL NOT show during the Title_Phase.
8. THE visitor SHALL be able to skip a title: pressing Escape, or a visible "Skip" control in the same place as the existing `room-skip`, SHALL end the title early (dissolve starts at once, over at least 0.6 seconds, no jump).
9. THE title text SHALL also be available to assistive technology: an `aria-live="polite"` element SHALL announce the season name (for example "Spring") when the title starts, and the visible text SHALL remain in the DOM only as that live region (the 3D letters are decoration).

### Requirement 2: Title look and timing

**User Story:** As a visitor, I want a big glowing title that forms and fades slowly, so that it feels dreamy and not abrupt.

#### Acceptance Criteria

1. THE Chapter_Title SHALL read the season name from `ROOM_TEXT.decisions[i].season` in upper case (SPRING, SUMMER, AUTUMN, WINTER). No second copy of the words SHALL exist in code.
2. THE title SHALL be drawn with the Forum font, using `drawTextCanvas` and the `FONT.title` constant.
3. THE particle color SHALL be `animalColor('snow-leopard')` (`#9fe8ff`) with the existing additive glow. No other color.
4. THE title SHALL hang above the slope, in front of the sky and behind nothing that hides it, at a position set in `slopeShape.ts` `LAYOUT` (one constant), and SHALL not overlap the leopard ghost or the decision cards.
5. THE timeline SHALL be: Gather 1.2 s, Hold 1.5 s, Dissolve 1.0 s. Total 3.7 s. These SHALL be exported constants.
6. THE Hold SHALL be exactly 1.5 s measured from the moment Gather reaches 1 to the moment Dissolve starts.
7. THE motion SHALL use eased curves (smoothstep) and per-particle delay as in `TitleParticles`, with no flash, no sudden brightening and no camera move.
8. THE title SHALL NOT use more than `TITLE_POINTS` particles (3,000 in Light_Mode, 6,000 otherwise), which is within the 20,000 per ghost budget.
9. THE title SHALL work with sound off. It SHALL add no sound.
10. THE geometry (point positions) SHALL be built once per season string and cached, and disposed on unmount.
11. THE canvas text SHALL wait for Forum to be loaded (`document.fonts.load`) before it is sampled, and SHALL NOT block the room if loading fails.
12. WHEN the room restarts ("Live her life again") or unmounts during a title, THE title SHALL be removed with no error and no leaked timers.

### Requirement 3: Reduced motion

**User Story:** As a visitor sensitive to motion, I want the titles to fade, so that nothing swirls at me.

#### Acceptance Criteria

1. WHILE Reduced_Motion is on, THE Chapter_Title SHALL NOT use particle gather, drift or dissolve. It SHALL fade in over 1.0 s, hold 1.5 s, and fade out over 1.0 s.
2. THE reduced-motion title SHALL show the season name as a soft glowing text (same Forum font, same color), static in position.
3. THE hold time of 1.5 s SHALL be the same in both modes, so the flow timing differs only by the gather and dissolve lengths. The flow SHALL use the total of the active mode (`titleTotalSeconds(reduced)`).
4. THE choice of mode SHALL be read once per page from `REDUCED_MOTION`, as other room parts do.
5. THE room camera's slow drift SHALL remain off in Reduced_Motion, as today.

### Requirement 4: Sky mood from the leopard value

**User Story:** As a visitor, I want the sky to warm when I protect her and cool when I harm her, so that I feel the result of my choices.

#### Acceptance Criteria

1. THE Sky_Mood target SHALL be `(decide(choices).leopard - 0.5) * 2`, in [-1, 1]. With no choices it is 0.
2. WHEN Sky_Mood is 0, THE sky SHALL equal Neutral_Sky exactly (same pixels as today).
3. WHEN Sky_Mood is positive, THE Sky_Colors SHALL blend from Neutral_Sky toward a warm set built only from palette colors: top toward `skyMid`, middle toward a violet-gold mix of `skyMid` and `ghost` (35% gold), horizon toward `cityHaze` by way of `skyMid` (teal to violet to gold, never straight from teal to gold, because that line passes through a muddy grey-green). THE blend at +1 SHALL stay at or below 0.85 of each path, so the night reads as night and the horizon stays readable.
4. WHEN Sky_Mood is negative, THE Sky_Colors SHALL blend from Neutral_Sky toward a cold set built only from palette colors: top toward `background`, middle toward `ridgeNear`, horizon toward `ridgeFar`. THE blend at -1 SHALL stay at or below 0.85 of each path.
5. THE mapping from Sky_Mood to Sky_Colors SHALL be continuous (no jumps) and monotonic along each channel's path (no overshoot or flicker between the two ends).
6. THE Sky_Colors SHALL never be pure black, never be grey (red, green and blue channels SHALL satisfy blue >= red and blue >= green for the cold set at all moods in [-1, 0]), and every channel SHALL stay in [0, 1].
7. WHEN the visitor makes a choice, THE target SHALL change at once, and Mood_Live SHALL ease toward it so that 95% of the distance is covered in about 3 seconds (exponential damping with rate 1.0 per second, `MathUtils.damp`, frame delta clamped to 0.1 s).
8. THE easing SHALL be frame-rate independent: the same elapsed time gives the same Mood_Live within 1% at 30 FPS and 120 FPS.
9. THE largest change of any Sky_Colors channel in one frame at 60 FPS SHALL stay below 0.01 after any single choice (the largest single-choice mood step is 0.28) and below 0.025 when the room restarts (a step of up to 1), so there is no visible step.
10. WHEN the room restarts, THE target SHALL return to 0 and the sky SHALL ease back to Neutral_Sky over the same 3 seconds.
11. WHEN Reduced_Motion is on, THE sky SHALL still ease over 3 seconds. A slow color cross-fade is not movement, and a fast change would be the abrupt one. (Open question 2.)
12. THE sky mood SHALL apply only in the snow leopard room. THE opening world SHALL keep Neutral_Sky, because `SkyGradient` is shared. THE default of the live value SHALL be 0.
13. THE mood SHALL change the sky gradient only. Fog, moon, stars, ridges and the city lights SHALL stay as they are today.
14. THE sky uniforms SHALL be updated each frame in place (no new `Color` objects per frame).

### Requirement 5: Performance, quality and credits

#### Acceptance Criteria

1. THE feature SHALL keep 60 FPS on a mid-range laptop: one extra `Points` object (at most 6,000 points) and three uniform writes per frame.
2. WHERE Light_Mode is on, THE title SHALL use 3,000 points or fewer.
3. THE feature SHALL add no model, sound, font or color. The fonts are the existing Forum. No `CREDITS.md` change is needed.
4. ONE component per file: `ChapterTitle.tsx` (particles) and `ChapterTitleFade.tsx` (reduced motion). The director picks one by `REDUCED_MOTION`.
5. THE feature SHALL not break the existing tests, except for the intended `roomFlow` changes (R6.4).
6. THE opening code (`src/opening/`) SHALL NOT be changed. The title sampling loop is copied into `ChapterTitle.tsx`.

### Requirement 6: Tests

#### Acceptance Criteria

1. THE test suite SHALL cover the title timeline (`chapterTimeline.ts`): `gather`, `dissolve` and `fade` stay within [0, 1] for every `t` (including negative, `NaN` and huge values); Hold lasts exactly 1.5 s between full gather and first dissolve; total is 3.7 s (normal) and 3.5 s (reduced); values are monotonic within each segment.
2. THE test suite SHALL cover `seasonTitle(i)`: indexes 0 to 3 give SPRING, SUMMER, AUTUMN, WINTER from `ROOM_TEXT`; out-of-range indexes give `null`.
3. THE test suite SHALL cover `skyMood.ts`:
   1. Sky_Mood 0 returns exactly Neutral_Sky.
   2. For `decide(choices).leopard` over all 31 choice lists, Sky_Mood is in [-1, 1] and the colors are in [0, 1].
   3. All-protective choices give a warmer result than neutral (higher red and higher green on the horizon) and all-harmful give a colder one (lower red on the horizon).
   4. The path is continuous: for 1,000 steps of Sky_Mood across [-1, 1], no channel changes by more than 0.01 between steps. The per-frame limits of R4.9 hold for every single-choice step and for a restart step.
   5. Cold colors satisfy blue >= red and blue >= green (never grey).
   6. No result is pure black.
4. THE test suite SHALL update `tests/roomFlow.test.ts` for the `title` phase: the full run is `prologue`, then four times `title`, `choosing`, `reacting`, then `epilogue`, `bridge`, `ending`; `choose` and `continue` are ignored in `title`; `advance` in `title` goes to `choosing`; restart works from `title`.
5. THE test suite SHALL cover the easing helper: stepping `damp(value, target, 1.0, dt)` for 3 s at 30, 60 and 120 FPS reaches at least 94% and at most 96% of the distance, and never overshoots.
6. THE tests SHALL be deterministic and run with `npm test`, in the style of `tests/decisions.test.ts` (node test runner, no DOM, no WebGL).

## Decisions (answered by the product owner)

1. A duller palette blue is fine for harmful choices. No new colors, never grey (R4.4, R4.6).
2. The sky mood keeps its 3 s ease under reduced motion (R4.11).
3. Skip stays: Escape and a Skip control (R1.8).
4. `TitleParticles` and the opening are not touched. The sampling loop is duplicated in `ChapterTitle.tsx` (R5.6).
5. Titles are shorter: gather 1.2 s, hold 1.5 s, dissolve 1.0 s, 3.7 s per season (R2.5).
