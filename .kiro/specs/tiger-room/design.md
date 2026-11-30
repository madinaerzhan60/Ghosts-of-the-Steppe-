# Design Document

## Overview

The Tiger Room is a new story room opened from the Awake Panel after the Turan tiger has
awakened in the hall. It replaces the current "His story is coming soon." placeholder with
a four-beat, subtitle-driven story followed by a facts screen, mounted the same way the
snow leopard's `DecisionRoom` is mounted today (full-screen `<Canvas>` plus an overlay UI,
toggled by a boolean in `src/App.tsx`).

Unlike the snow leopard room, the Tiger Room has no branching decisions — the visitor can
only move forward (Continue), jump ahead (Skip), or restart from the facts screen. The
scene's look changes per beat (full forest → cleared shore → regrowing forest → Umit's
light arriving), driven by a small linear story-position value rather than the leopard
room's four-dimensional decision state.

The design reuses, almost unchanged, four pieces of the snow leopard room:

- The **reducer pattern** of `roomFlow.ts` (a pure `(state, action) → state` function with
  an `INITIAL_*` constant), reused as `tigerFlow.ts`.
- The **subtitle component** pattern of `LeopardLine.tsx` (fade-in lines, `aria-live`
  region, Continue button timing), reused as `TigerLine.tsx`.
- The **live/target value split** of `storyLive.ts` (a `*Targets` object the director writes
  to, a `*Live` object eased every frame and read by the scene), reused as `tigerLive.ts`.
- The **ghost-from-GLB** approach of `LeopardGhost.tsx` (`sampleSurface` + a shared GLSL
  shader driven by a brightness/drift uniform), reused for the tiger.

New, tiger-specific pieces: the forest (reeds, turanga poplars, river, fireflies), the
beat-to-scene mapping, the content-gating logic that drops unsourced story lines, and the
facts screen (new layout: no decision slope, no ending "what people did" panel — a focused
three-fact dialog with two buttons).

## Architecture

```mermaid
flowchart TD
    AP["AwakePanel (Hear his story)"] -->|onEnterRoom| App["App.tsx: roomOpen state"]
    App -->|mounts| TR["TigerRoom.tsx (director, was DecisionRoom)"]
    TR -->|dispatch| TF["tigerFlow.ts (reducer)"]
    TF -->|phase| TR
    TR -->|writes targets| TL["tigerLive.ts (targets + live)"]
    TL -->|eased each frame| TS["TigerScene.tsx"]
    TR --> TLine["TigerLine.tsx (subtitles)"]
    TR --> FS["FactsScreen.tsx"]
    TS --> Forest["ForestFloor / Reeds / Poplars / River / Fireflies / Moon"]
    TS --> TG["TigerGhost.tsx"]
    TS --> UL["UmitLight.tsx"]
    TC["tigerContent.ts (story lines, kind+source)"] --> TR
    AJ["animals.json (turan-tiger facts)"] --> TC
    AJ --> FS
```

### Phase and scene flow

```mermaid
stateDiagram-v2
    [*] --> beat1
    beat1 --> beat2: continue
    beat2 --> beat3: continue
    beat3 --> beat4: continue
    beat4 --> facts: continue
    beat1 --> facts: skip / escape
    beat2 --> facts: skip / escape
    beat3 --> facts: skip / escape
    beat4 --> facts: skip / escape
    facts --> beat1: restart
    facts --> [*]: back to hall (onExit)
```

`facts` has no `skip`/`continue` transition (both are ignored there); the only way out of
`facts` is `restart` (back to `beat1`) or the "Back to the hall" button, which is not a flow
action at all — it calls `onExit` directly without routing through the reducer.

## Components and Interfaces

All new 3D pieces are React Three Fiber components, one per file, under `src/room/tiger/`
(mirrors the existing flat `src/room/` for the leopard; a subfolder keeps the two rooms'
files from colliding on names like `*Ghost.tsx`, `*Line.tsx`, `*Scene.tsx`).

| File | Responsibility |
|---|---|
| `src/room/tiger/tigerFlow.ts` | Pure reducer: `Phase = 'beat1'\|'beat2'\|'beat3'\|'beat4'\|'facts'`, actions `continue`, `skip`, `escape`, `restart`. No React, no clock, no randomness — same shape as `roomFlow.ts`. |
| `src/room/tiger/tigerContent.ts` | Loads `src/content/tigerStory.json`, resolves each line's `kind`/`source` against `animals.json` facts, and exports `resolvedBeats(lang)`: `(SubtitleLine[] \| null)[]` indexed by beat, with unsourced lines dropped and fully-empty beats resolved to `null`. |
| `src/content/tigerStory.json` | The four beats' lines as data: `{ beat: 1-4, lines: { text: {en, ru?}, kind: 'feeling'\|'fact', sourceFactYear?: number }[] }[]`. Satisfies Requirement 7. |
| `src/room/tiger/TigerRoom.tsx` | Director (replaces `DecisionRoom.tsx`'s role for this animal): owns the reducer, the Escape/keyboard wiring, the Continue/Skip buttons, timers, and mounts `TigerScene` + `TigerLine` + `FactsScreen`. |
| `src/room/tiger/TigerScene.tsx` | The `<Canvas>` contents: sky/moon/river/forest/fireflies, `TigerDirector`, `TigerCamera`, `TigerGhost`, `UmitLight`. Mirrors `RoomScene.tsx`. |
| `src/room/tiger/TigerDirector.tsx` | Per-frame easing of `tigerLive` toward `tigerTargets` (mirrors `RoomDirector.tsx`), keyed off the current phase rather than a decision vector. |
| `src/room/tiger/TigerCamera.tsx` | Slow continuous drift, same technique as `RoomCamera.tsx`, with a different fixed look-at per beat (eased, never cut). |
| `src/room/tiger/tigerLive.ts` | `tigerTargets` (written by `TigerRoom`/`TigerDirector` on phase change: `treesCleared: 0..1`, `treesGrown: 0..1`, `umit: 0..1`, `ghostWalk: 0..1`) and `tigerLive` (eased copies read every frame by scene parts). Mirrors `storyLive.ts`. |
| `src/room/tiger/TigerGhost.tsx` | Particle ghost from `public/models/tiger.glb`, built with `sampleSurface` + `fitStatue`, reusing `ghostShaders.ts`. Walks slowly along the shore during beat 2 (position eased from `tigerLive.ghostWalk`). |
| `src/room/tiger/ReedBed.tsx`, `TurangaPoplars.tsx`, `TugaiRiver.tsx`, `TigerFireflies.tsx`, `UmitLight.tsx` | Procedural forest/river/fireflies/second-light pieces, one component per file (Requirement 5.8), all colors from `palette` except the tiger's own color. `TurangaPoplars` reads `tigerLive.treesCleared`/`treesGrown` to fade trees out one by one in beat 2 and grow new ones in beat 3 (a small per-tree seeded stagger, same technique as `Fireflies.tsx`'s per-particle phase). |
| `src/room/tiger/TigerLine.tsx` | Subtitle component, a trimmed copy of `LeopardLine.tsx`: same fade/`aria-live`/Continue-timing behavior, but lines come from `tigerContent.resolvedBeats` instead of a fixed `ROOM_TEXT` array, and `tone` is always the tiger's own color (no "guide" tone — Üki does not appear in this room per the requirements). |
| `src/room/tiger/FactsScreen.tsx` | The closing dialog: up to three sourced facts (ascending year), "Keep him here" (hidden if no `fund.url`), "Back to the hall". Modeled on `Ending.tsx`'s fact/fund rendering but simplified to the fixed three-fact layout of Requirement 9 (no measures list, no "what people did" framing). |
| `src/room/tiger/tiger.css` | Facts-screen and subtitle styling, following the same CSS variable (`--animal`) convention as `room.css`. Reuses `.room-continue`/`.room-skip` keyframes from `room.css` where the look is identical; adds only what's new (forest-specific layout). |

### Integration points

- **`src/awaken/AwakePanel.tsx`**: the `turan-tiger` branch's `onClick={() => setNote(...)}`
  is replaced with `onClick={onEnterRoom}`, matching the existing `snow-leopard` branch
  exactly (both animals now call the same prop). The `note`/`setNote` state and the
  `<p className="awake-panel__note">` can stay (harmless, unused for these two animals) or
  be removed; removing it is preferred since no caller sets it anymore once the tiger
  branch stops doing so — this is a one-line simplification `App.tsx` doesn't depend on.
- **`src/App.tsx`**: `roomOpen` currently assumes "the snow leopard's room." It becomes
  aware of *which* room to open. Minimal change: `roomOpen` becomes
  `roomOpen: 'snow-leopard' | 'turan-tiger' | null`, `AwakePanel`'s `onEnterRoom` passes the
  animal id (`onEnterRoom={() => setRoomOpen(info.id)}` inside `AwakePanel`, or `App` reads
  `awakening.active`'s animal), and the mount point becomes:
  ```tsx
  {roomOpen === 'snow-leopard' && <DecisionRoom onExit={() => setRoomOpen(null)} />}
  {roomOpen === 'turan-tiger' && <TigerRoom onExit={() => setRoomOpen(null)} />}
  ```
  The walk-lock effect (`setWalkLocked(awakening.active !== null || roomOpen)`) changes its
  condition to `roomOpen !== null`. `frameloop={roomOpen ? 'never' : 'always'}` keeps working
  unchanged since it only checks truthiness.

## Data Models

### Story content (`src/content/tigerStory.json` + loader types)

```ts
type StoryLineKind = 'feeling' | 'fact'

interface StoryLine {
  text: { en: string; ru?: string }
  kind: StoryLineKind
  /** Required when kind is 'fact': the animals.json Fact.year this line is backed by. */
  sourceFactYear?: number
}

interface StoryBeat {
  beat: 1 | 2 | 3 | 4
  lines: StoryLine[]
}
```

`tigerContent.ts` resolves this against `loadAnimals()`'s turan-tiger record (which already
drops unsourced `Fact`s — see `loadAnimals.ts`):

```ts
function resolvedBeats(lang: Lang): (ResolvedLine[] | null)[]
// ResolvedLine = { text: string }  — kind/source stripped after resolution, UI only needs text

function isLineShowable(line: StoryLine, sourcedYears: ReadonlySet<number>): boolean {
  return line.kind === 'feeling' || (line.sourceFactYear !== undefined && sourcedYears.has(line.sourceFactYear))
}
```

A beat whose `lines.filter(isLineShowable)` is empty resolves to `null`; `tigerFlow`'s
`continue`/`skip` transitions skip over any beat index whose resolved lines are `null`
(Requirement 8.3), falling through to the next non-null beat or to `facts` if none remain.

At today's content (three sourced facts: 1948, 2018, 2026) and the lines listed in
Requirement 7.5, beat 2's second sentence ("For seventy years, there was silence.") and
beat 4's "It means hope." have no backing year and are dropped at the clause/line level per
the table in the requirements; no beat is fully emptied by today's data, so no beat is
skipped today. The skip-on-empty-beat behavior exists for correctness as content changes.

### Flow state

```ts
type Phase = 'beat1' | 'beat2' | 'beat3' | 'beat4' | 'facts'
type Flow = { phase: Phase }
type FlowAction = { type: 'continue' } | { type: 'skip' } | { type: 'restart' }
// Escape dispatches the same { type: 'skip' } action (Requirement 4.6 mirrors 4.2).
```

### Facts screen input

Reuses `Fact` from `src/content/types.ts` unchanged. `FactsScreen` receives
`facts: Fact[]` already filtered to sourced-only by `loadAnimals()`, sorts by `year`
ascending, and takes at most 3.

### Scene targets (`tigerLive.ts`)

```ts
export const tigerTargets = {
  treesCleared: 0, // 0 = full forest, 1 = shore empty (beat 2)
  treesGrown: 0,   // 0 = no new growth, 1 = full new forest (beat 3)
  umit: 0,         // 0 = Umit's light absent, 1 = fully arrived (beat 4)
  ghostWalk: 0,    // 0..1 position along the shore walk (beat 2)
}
export const tigerLive = { treesCleared: 0, treesGrown: 0, umit: 0, ghostWalk: 0, brightness: 1 }
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid
executions of a system — essentially, a formal statement about what the system should do.
Properties serve as the bridge between human-readable specifications and
machine-verifiable correctness guarantees.*

The project has no third-party property-based testing library installed; existing tests
(`roomFlow`/`decisions`/`awaken` tests under `tests/`) implement property checks by hand,
combining **exhaustive enumeration** of small input spaces (e.g. `allChoices()` in
`decisions.test.ts`) with a **seeded random generator** (`seededRandom`) for larger spaces,
run with plain `node:test`. The properties below follow that same convention: each is
implemented as a `node:test` case that either enumerates the whole input space or draws at
least 100 seeded-random samples from it.

### Property 1: Continue-only sequences visit every phase once, in order

For all sequences of `continue` actions applied in order from the initial flow state, the
sequence of phases visited (including the initial phase) is exactly the prefix of
`['beat1', 'beat2', 'beat3', 'beat4', 'facts']` of the corresponding length, with no phase
repeated, none omitted, and `facts` absorbing all further `continue` actions (the phase
after reaching `facts` never changes under further `continue`).

**Validates: Requirements 2.2, 2.3, 2.4, 2.5, 2.6**

### Property 2: Skip and Escape always land on facts, from any beat, and never pass through it

For all phases `p` in `{beat1, beat2, beat3, beat4}`, dispatching `skip` (or, equivalently,
an Escape key press) from `p` transitions the flow to `facts` in a single step, and for all
sequences mixing `continue` and `skip` actions, the first occurrence of `skip` always
produces `facts` as the next phase, regardless of how many `continue` actions preceded it.

**Validates: Requirements 4.1, 4.2, 4.3, 4.5, 4.6**

### Property 3: No action sequence of Continue/Skip/Restart reaches an exit without passing through facts

For all finite sequences of `continue`, `skip` and `restart` actions applied from the
initial state, the only way the sequence's resulting phase history contains a transition
out of the Tiger Room's phases (i.e. a call to `onExit`) is if that call happens outside the
reducer entirely (via the dedicated "Back to the hall" handler) — the reducer itself never
produces a phase outside `{beat1..4, facts}`, so `facts` is always the terminal phase of any
pure flow-action sequence.

**Validates: Requirements 4.3, 4.5**

### Property 4: Restart returns to the initial phase

For all flow states with `phase === 'facts'`, dispatching `restart` produces a flow state
identical to the initial flow state (`phase === 'beat1'`).

**Validates: Requirements 2.7**

### Property 5: A story line of kind `fact` is shown if and only if its year has a sourced Fact

For all story lines and all sets of sourced fact years (drawn from random subsets of
`{1948, 2018, 2026}` plus synthetic years not present, to also exercise the "no backing
entry" branch), a line of kind `feeling` is always shown, and a line of kind `fact` is shown
if and only if `sourceFactYear` is a member of the sourced-years set.

**Validates: Requirements 8.1, 8.2, 8.4, 8.6**

### Property 6: A beat with no showable lines is skipped by the flow

For all synthetic beat contents (random combinations of `feeling` lines, sourced `fact`
lines, and unsourced `fact` lines, including the all-unsourced case), if every line of a
beat resolves to not-showable, then `continue`/`skip` transitions that would land on that
beat instead land on the next beat with at least one showable line, or on `facts` if none
remain after it.

**Validates: Requirements 8.3**

### Property 7: Only sourced facts, in ascending year order, ever reach the Facts Screen

For all sets of `Fact` records (random subsets of sourced and unsourced facts, in random
input order, 0 to 5 facts), the list passed to `FactsScreen` contains exactly the sourced
ones (non-empty `https` `source`), at most 3 of them, sorted ascending by `year`, with no
reordering of equal-content facts and no fact appearing that was not in the input set.

**Validates: Requirements 8.8, 9.1, 9.4, 9.5, 9.6**

### Property 8: The Facts Screen's rendered output contains every shown fact's year, text and source link

For all lists of up to 3 sourced facts, the rendered Facts Screen markup contains, for each
fact, its `year`, its English `text`, and an anchor whose `href` equals its `source` and
whose attributes include `target="_blank"` and `rel="noopener noreferrer"`.

**Validates: Requirements 9.2, 9.3**

### Property 9: "Keep him here" always targets the record's fund URL and never changes phase

For all fund values (a present non-empty URL, an empty string, and `undefined`), the "Keep
him here" button is rendered if and only if the URL is a non-empty string, and when
rendered, activating it opens exactly that URL with `rel="noopener noreferrer"` and leaves
the current phase (`facts`) unchanged.

**Validates: Requirements 10.1, 10.2, 10.3**

### Property 10: The Tiger Room never mutates external saved state

For all sequences of `continue`, `skip` and `restart` actions, and for a final "Back to the
hall" exit, no call is made to the hall's case/awaken store mutators (`awakeStore`) or to
any writer of `animals.json` — verified with a spy that fails the test if invoked during any
such sequence.

**Validates: Requirements 11.3**

### Property 11: Light Mode's particle budgets never exceed normal mode's, and never exceed the global cap

For all particle-count constants defined for the Tiger Room (`TIGER_GHOST_POINTS`,
`TIGER_FIREFLIES`, `TIGER_REED_COUNT`, `TIGER_MIST_LAYERS` or equivalent), the Light Mode
value is less than or equal to the normal-mode value, strictly lower for the ghost,
fireflies, reeds and mist as required, and both values are at most `MAX_POINTS_PER_GHOST`
(20,000) for the ghost specifically.

**Validates: Requirements 12.2, 12.3, 12.4**

### Redundancy Review

Initial analysis produced overlapping candidates for the beat-order and skip-order
guarantees (Requirements 2.3/2.4/2.6, and 4.1/4.2/4.3/4.4/4.5/4.6). Property 1 subsumes the
individual `beatN → beat(N+1)` and `beat4 → facts` transition checks, since they are each a
single step inside the longer ordered sequence it verifies. Property 2 merges the Skip
visibility rule (4.1/4.4 are complementary cases of one "Skip shown iff phase is a beat
phase" function) with the Skip/Escape transition rule (4.2/4.6, since Escape is implemented
as the same action as Skip). Property 7 merges the fact-count/truncation rule (9.1/9.6), the
unsourced-fact filter (9.5, already covered by the same filter as 8.8), and the ordering
rule (9.4) into a single property over the same input (a set of candidate facts), since all
three describe one data pipeline (`filter sourced → sort by year → take 3`) and testing
them separately would re-run the same pipeline for overlapping assertions.

## Error Handling

- **Missing or malformed `tigerStory.json` entry** (e.g. a `fact` line with no
  `sourceFactYear`): treated as not-showable by `isLineShowable` (same path as an
  out-of-range year), never thrown — a content bug degrades to "line omitted," never to a
  broken room. A `console.warn` in development builds (gated the same way `SHOW_TODO` is
  today) flags the gap without affecting production visitors.
- **Missing `tiger.glb` or slow load**: `TigerScene` wraps `TigerGhost` in the existing
  `ModelErrorBoundary` (as `RoomScene.tsx` does for the leopard), so a load failure removes
  only the ghost, not the room.
- **No sourced facts at all** (hypothetical future data regression): `FactsScreen` renders
  its title and buttons with an empty fact list rather than crashing; "Keep him here" still
  depends only on `fund.url`, independent of the fact list.
- **No `fund.url`**: the button is omitted (Requirement 10.3), not rendered disabled —
  avoids a dead-end focus target.
- **Visitor presses Escape mid-animation (e.g. during a tree-growing transition)**: the flow
  transition is instant and pure; `TigerDirector`'s eased values simply retarget toward the
  `facts` scene state on the next frame, so there is no special-cased interruption handling
  needed — eased values are always safe to retarget.
- **Reduced-motion or Light Mode active while beats are transitioning**: scene transitions
  (tree clearing/growth, Umit's light arriving) still occur but with drift/sway disabled and
  lower particle counts; they are never skipped outright, since the transitions carry the
  story (Requirement 6), only ambient motion is reduced.

## Testing Strategy

**Unit tests** (concrete examples, edge cases, DOM/integration points — `node:test`,
following the existing `tests/*.test.ts` convention):

- `tigerFlow` starts at `beat1` on a fresh reducer (2.2).
- `AwakePanel` renders a "Hear his story" button for `turan-tiger` that calls `onEnterRoom`
  and no longer renders "His story is coming soon." (1.1, 1.2, 15.8).
- `App`'s room-mount logic opens `TigerRoom` for `turan-tiger` and `DecisionRoom` for
  `snow-leopard`, and `onExit` resets `roomOpen` to `null` for each (1.6, 11.1).
- `TigerLine` shows all of a beat's resolved lines in the tiger's color regardless of a
  mocked sound-off state, and moves focus to the Continue control once it mounts (3.1, 3.2,
  3.5).
- The exact beat text in Requirement 7.5, after content-gating, matches the table in
  "Source gaps that block display" against the current `animals.json` (7.5, 8.4, 8.6).
- `FactsScreen` renders "Keep him here" and "Back to the hall" with the current
  `fund.url`/record data (9.7, 9.8, 9.9, 15.6).
- Particle count constants for the Tiger Room are read from `src/config/quality.ts`, not
  hardcoded (12.2, 12.3).
- `REDUCED_MOTION` disables `TigerCamera`'s sway term (12.7).
- `getCaseAnimal('turan-tiger')` and the room's dispose effect call `geometry.dispose()` /
  `material.dispose()` on unmount (12.8, smoke-level check: a WebGL context mock confirming
  the calls happen, not a full render).

**Property tests** (universal properties, hand-rolled in the house style — exhaustive
enumeration for small spaces, `seededRandom` with at least 100 samples otherwise, each
tagged with the design property it implements):

- **Feature: tiger-room, Property 1**: exhaustive enumeration of all `continue`-only
  sequences up to length 6 (covers the 5-phase path plus overrun), asserting the visited
  phase sequence matches the expected prefix every time.
- **Feature: tiger-room, Property 2**: exhaustive enumeration over `phase ∈ {beat1..4}` for
  the single-step `skip`/Escape transition, plus 100 seeded-random mixed
  `continue`/`skip` sequences for the "first skip always lands on facts" check.
- **Feature: tiger-room, Property 3**: 100 seeded-random sequences of
  `continue`/`skip`/`restart`, asserting the reducer's phase is always a member of
  `{beat1..4, facts}` and that only the dedicated exit handler (never the reducer) can
  trigger `onExit`.
- **Feature: tiger-room, Property 4**: direct check (single case, since the input space is
  one state) — kept alongside the property tests since it is the base case Property 1's
  round trip depends on.
- **Feature: tiger-room, Property 5**: 100 seeded-random combinations of line
  kind/year/sourced-years-set.
- **Feature: tiger-room, Property 6**: 100 seeded-random synthetic beat contents.
- **Feature: tiger-room, Property 7**: 100 seeded-random fact sets (sourced/unsourced mix,
  random order, 0-5 facts).
- **Feature: tiger-room, Property 8**: 100 seeded-random fact lists of size 0-3.
- **Feature: tiger-room, Property 9**: exhaustive enumeration over the three fund-value
  cases (present, empty, undefined).
- **Feature: tiger-room, Property 10**: 100 seeded-random action sequences with a spy on
  `awakeStore`'s mutators.
- **Feature: tiger-room, Property 11**: direct assertion over the fixed, small set of
  particle-budget constant pairs (enumeration, since the input space is the constants
  themselves, not generated data).

Together, the unit tests pin down the fixed content and wiring points named in Requirements
1, 3, 7, 9, 12 and 15.8, and the property tests cover the combinatorial behavior — ordering,
skipping, content gating, fact selection, and state isolation — named in Requirements 2, 4,
8, 9, 10, 11 and the automated-test list in Requirement 15.
