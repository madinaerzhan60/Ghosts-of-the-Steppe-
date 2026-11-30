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

- `tiger-room`: the Turan tiger's story room, opened from the awake panel. Story lines that have no source are listed as blocked.
- `leopard-chapters-mood`: season title cards made of particles in the snow leopard room, and a sky that eases warmer or colder after each choice.
- `personal-hold-to-wake`: asking the visitor's name at the doors, and waking an animal by holding the glass for about 1.6 seconds.
- `spirit-cards`: a downloadable PNG card for each woken animal, and an "N of 6 spirits kept" counter.

Status from the `tasks.md` checkboxes: `leopard-chapters-mood` is mostly checked off. The manual browser pass and tuning the title position are open, and `src/room/skyMood.ts` is not in the repo. In `personal-hold-to-wake` no task is checked.

## Hooks (`.kiro/hooks`)

- `validate-animals-sources`: when `src/content/animals.json` is saved, the agent checks that every fact has a non-empty `https://` source and every animal has a `fund.url`. It reports problems and edits nothing.
- `credits-reminder`: when a file is added to `public/models`, the agent checks for a `CREDITS.md` row. If there is none, it asks for the author and license instead of guessing. It also checks the Draco and 3 MB limits.

## Property-style tests

`tests/decisions.test.ts` tests the decision room's pure function `decide(choices)`. It runs every possible input (all 31 choice lists of length 0 to 4) and 500 lists from a seeded random generator. It checks that values stay in 0..1, that the same input gives the same output, and that changing one choice from A to B never dims the leopard. The project used `fast-check` at one point and dropped it (commit `68ced0b`) in favor of this seeded generator.

## Parallel agents

The repository has no record of parallel agent runs, so none are claimed here.

## Example: spec to code

The `leopard-chapters-mood` spec asked for a chapter title before each season, held for 1.5 seconds, and for a reduced-motion fallback.

- Requirement: a `title` step before each season. Code: `src/room/roomFlow.ts` has the phase `title` between `prologue` and `choosing`.
- Requirement: timing and reduced-motion rules as pure logic first. Code: `src/room/chapterTimeline.ts`, tested in `tests/chapterTimeline.test.ts`. `tests/roomFlow.test.ts` was updated for the new phase.
- Requirement: no new colors, and the title uses the leopard's color. The spec's conflict table resolves this with palette colors and `animalColor('snow-leopard')`, not a hard-coded hex.

The snow leopard decision room itself came before the specs. It is in commit `0c213c6`, and its logic is `src/room/decisions.ts`.
