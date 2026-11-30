# How Kiro was used

## Steering (`.kiro/steering`)

All three files have `inclusion: always`, so they apply to every session.

| File | What it sets |
|---|---|
| `facts.md` | Every fact lives in `src/content/animals.json` with a `source` URL. No invented numbers, dates or quotes. A fact without a source is not shown. English is required, Russian is optional. |
| `look.md` | The "blue hour night" mood and palette (shared in `src/theme/palette.ts`), one glow color per animal, fonts (Forum, Golos Text, PT Mono), three states per animal (stone, particle ghost, solid light), no jump scares, subtitles always on. |
| `three.md` | One React Three Fiber component per file, 60 FPS target, at most 20,000 particles per ghost, a light-mode flag, `.glb` models with Draco and at most 3 MB, and a `CREDITS.md` entry for every asset. |

## Specs (`.kiro/specs`)

Each spec has `requirements.md` and `design.md`. All except `tiger-room` also have `tasks.md`.

- `tiger-room`: the Turan tiger's story room. It was written when stories opened from an awake panel; they now open from the case button "Hear his story". Story lines that have no source are listed as blocked.
- `leopard-chapters-mood`: season title cards made of particles in the snow leopard room, and a sky that eases warmer or colder after each choice.
- `personal-hold-to-wake`: asking the visitor's name at the doors, and waking an animal by holding the glass for about 1.6 seconds. This is the old glass design. Its code (`src/awaken/`, `CaseCracks.tsx`) was removed in commit `c40673f` and the spec was not updated.
- `spirit-cards`: a downloadable PNG card and an "N of 6 spirits kept" counter. The lantern hall and finale (below) replaced it with "N of 4 remembered" and one "I remembered N spirits" card. The spec was not updated.

Status from the `tasks.md` checkboxes: `leopard-chapters-mood` is mostly checked off. The manual browser pass and tuning the title position are open, and `src/room/skyMood.ts` is not in the repo. In `personal-hold-to-wake` no task is checked.

## Hooks (`.kiro/hooks`)

- `validate-animals-sources`: when `src/content/animals.json` is saved, the agent checks that every fact has a non-empty `https://` source and every animal has a `fund.url`. It reports problems and edits nothing.
- `credits-reminder`: when a file is added to `public/models`, the agent checks for a `CREDITS.md` row. If there is none, it asks for the author and license instead of guessing. It also checks the Draco and 3 MB limits.

## Property-style tests

`tests/decisions.test.ts` tests the decision room's pure function `decide(choices)`. It runs every possible input (all 31 choice lists of length 0 to 4) and 500 lists from a seeded random generator. It checks that values stay in 0..1, that the same input gives the same output, and that changing one choice from A to B never dims the leopard. The project used `fast-check` at one point and dropped it (commit `68ced0b`) in favor of this seeded generator.

## The lantern hall

Commit `c40673f` replaced the glass awakening with lanterns. The visitor no longer holds or cracks the glass.

- Each of the four cases has one button, shown only when the walk rests at that case and the camera has arrived (`src/lantern/CaseActions.tsx`). It reads "Light the lantern" and, once lit, "Hear his story" or "Hear her story". The snow leopard's button opens the decision room; the other three open their short stories.
- Lit lanterns are plain module state (`src/lantern/lanternStore.ts`) that survives a story being opened and closed. A lit lantern is never put out, and a case fills with warm light in 0.8 s (`lanternState.ts`).
- A small bar at the top shows "N of 4 remembered" with one lantern icon per animal in its own color (`ProgressHud.tsx`).
- The walk goes one stop at a time (`src/walk/steps.ts`), with Back and Next buttons.
- Tests: `tests/lanterns.test.ts` and `tests/walkSteps.test.ts`.

## The finale

When all four lanterns are lit, Üki says "You remembered all of them. Come." and a button "Step through the window" appears at the last stop (`src/finale/FinaleButton.tsx`).

- The window opens a story scene with its own picture and video (`/story/finale/`) and three caption lines (`FinaleRoom.tsx`).
- The last card (`FinaleCard.tsx`) lists one link per animal that has a fund in `animals.json` (`finaleActions.ts`), a "Save your card" button that draws a 1080 x 1350 PNG "I remembered N spirits of the steppe" (`cardImage.ts`, `cardModel.ts`), and "Walk the hall again".
- Tests: `tests/finale.test.ts`.

## Parallel agents

You told me that six agents ran in parallel on 2026-11-30. The git log has one author and does not label agents, so the list below is matched to the commits and files in each area, not to a record of who ran what.

| Agent | What the repository shows |
|---|---|
| QA agent | `QA.md`, a report that says it changed no code, with browser runs on desktop and mobile. Its findings were fixed in `6ee6908` ("Fix QA findings"). |
| Deploy agent | `vercel.json` and a "Deploy" section in `README.md`, in `1c3ae47` ("Deploy config for Vercel"). |
| Docs agent | `README.md` (story, how to play, the animals) and this file, in `6051eeb`. |
| Story agent | The short stories of the tiger, saiga and seal with 1080p videos (`3630317`), sharper scenes (`99236fd`), then plain `<video>` playback, word-by-word captions, "Did you know?" cards, the map and ambient sound (`c40673f`). |
| Hall agent | The lantern hall, the walk steps and the finale, in `c40673f`. |
| Üki agent | The live SVG Üki (`6051eeb`) and the "Cute chibi Üki" redraw (`2a6c9d5`). `QA.md` notes that the guide was rewritten while it tested. |

`QA.md` also records that the working tree changed under its feet while it ran. That is the main cost of running agents in parallel in one working tree: one agent's unfinished edits can break another's build or tests.

## Example: spec to code

The `leopard-chapters-mood` spec asked for a chapter title before each season, held for 1.5 seconds, and for a reduced-motion fallback.

- Requirement: a `title` step before each season. Code: `src/room/roomFlow.ts` has the phase `title` between `prologue` and `choosing`.
- Requirement: timing and reduced-motion rules as pure logic first. Code: `src/room/chapterTimeline.ts`, tested in `tests/chapterTimeline.test.ts`. `tests/roomFlow.test.ts` was updated for the new phase.
- Requirement: no new colors, and the title uses the leopard's color. The spec's conflict table resolves this with palette colors and `animalColor('snow-leopard')`, not a hard-coded hex.

The snow leopard decision room itself came before the specs. It is in commit `0c213c6`, and its logic is `src/room/decisions.ts`.
