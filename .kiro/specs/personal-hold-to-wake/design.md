# Design Document

## Overview

Two small pure modules hold the logic (name and hold), so they can be tested without React or WebGL. Thin UI pieces call them. The existing awakening store and timeline are reused, with one change: the crack step moves from the wake timeline into the hold.

```mermaid
flowchart TD
    WD["useWelcomeDialogue (3 lines)"] -->|after last line| NP["NamePrompt.tsx (stage 'ask')"]
    NP -->|sanitizeName| VN["visitorName.ts (store, localStorage in try/catch)"]
    NP -->|advanceStage 'fly'| FL["Üki flies to doors"]
    VN --> FN["fillName.ts"]
    FN --> UL["Üki: 'Follow me, {name}.'"]
    FN --> WK["wake.ts: wakeLine"]
    PD["DisplayCase pointer events"] --> HS["holdStore.ts (per-case progress)"]
    KB["WakeButton keydown/keyup"] --> HS
    HS -->|stepHold(dt)| HM["holdModel.ts (pure)"]
    HS -->|completed| WK
    WK -->|startAwake| AS["awakeStore.ts"]
    HS -->|progress| CP["caseProgress.ts: cracks = hold progress"]
    HS --> HT["holdTone.ts (Web Audio)"]
    HS --> HH["HoldHint.tsx"]
```

## Components and Interfaces

### `src/visitor/sanitizeName.ts` (pure)

```ts
export const NAME_MAX = 20
export function sanitizeName(raw: unknown): string | null
```
Steps: non-string gives `null`. Remove tags with `/<[^>]*>?/g` (an unclosed `<` also goes), then remove `<`, `>`, `&`, control characters (`\p{Cc}`, `\p{Cf}`), collapse `\s+` to one space, trim, cut to 20 code points with `Array.from(s).slice(0, 20).join('')`, trim. Empty gives `null`. Keeps letters, digits, spaces, `-`, `'`. The text between `<script>` tags is kept as plain text (it is harmless as text); the tag itself is removed.

### `src/visitor/fillName.ts` (pure)

```ts
export function fillName(template: string, name: string | null): string
```
With a name: `template.split('{name}').join(name)` (single pass, no `$` patterns, the name is not rescanned). Without a name: the ordered rules from requirement 4.5, then collapse spaces, trim, capitalize the first letter only if a rule changed the start.

### `src/visitor/visitorName.ts`

```ts
export function getVisitorName(): string | null
export function setVisitorName(name: string | null): void   // null removes
export function useVisitorName(): string | null              // useSyncExternalStore
```
Module variable holds the in-memory name. `localStorage` access is in `try/catch`; failures are swallowed. Values read from storage go through `sanitizeName`. Key: `ghosts.visitorName`. The storage object is injectable (`setStorageForTests`) so tests can pass a throwing fake.

### `src/opening/NamePrompt.tsx` + `namePrompt.css`

A new stage `ask` is added between `speak` and `fly` in `openingStore.ts`. `useWelcomeDialogue` calls `advanceStage('ask')` after the last line instead of `'fly'`. The prompt shows Üki's line "Who comes to wake them?" as a subtitle (always on), a `<form>` with one `<input>` (Forum, glowing underline using `box-shadow`/`border-bottom` in palette `ukiBody` ice-blue, focus glow grows slowly), and two buttons. Submit runs `sanitizeName`, stores, and `advanceStage('fly')`. `onWalkIntent` ignores the `ask` stage (guard in `useWelcomeDialogue` is already `stage === 'speak'`; `walkInput` must also not treat keys in the input as walk intents, using its existing `isControl(e.target)` check and adding `input`). After `fly` begins, a subtitle shows `fillName(SCRIPT.follow.text, name)`.

Script additions in `script.en.json`:
```json
"ask":    { "text": "Who comes to wake them?" },
"follow": { "text": "Follow me, {name}." },
"hold":   { "text": "Press and hold the glass" }
```

### `src/awaken/holdModel.ts` (pure)

```ts
export const HOLD_SECONDS = 1.6
export const HEAL_RATE = 1.25            // per second
export const MAX_DT = 0.1

export type HoldState = { progress: number; done: boolean }
export const HOLD_START: HoldState = { progress: 0, done: false }

/** One step. `holding` = a gesture is active. Never leaves [0,1]. Never reports done unless holding. */
export function stepHold(s: HoldState, holding: boolean, dt: number): HoldState
```
- `dt` is sanitized: non-finite or negative gives 0, then `min(dt, MAX_DT)`.
- Holding: `progress = min(1, progress + dt / HOLD_SECONDS)`. `done` becomes true when progress hits 1 while holding, and stays true (so completion fires once).
- Not holding and not done: `progress = max(0, progress - dt * HEAL_RATE)`.
- Once `done` is true, the state no longer changes (the awakening took over).
- Because `done` needs a step with `holding === true`, a release can never wake.

### `src/awaken/holdStore.ts`

Plain module state like `awakeStore.ts`:
```ts
export const hold = { caseId: null as string | null, state: HOLD_START, holding: false }
export function beginHold(caseId: string): boolean   // false if awake.active, another case held, case not stone
export function endHold(caseId: string): void        // release: holding = false
export function tickHold(dt: number, onComplete: (id: string) => void): void
export function holdProgress(caseId: string): number
export function cancelAllHolds(): void
```
`tickHold` runs once per frame (from the existing awake director `useFrame`). It steps the model; when `done` flips true it calls `onComplete(caseId)` once, which calls `wakeCase`. When a released hold heals to 0, `hold.caseId` becomes `null`. Healing continues after release for a case that is no longer held, so each case needs its own progress: `progress: Record<string, number>` with a single `holding` id. Only one case can be held, but several can be healing.

### Input wiring

- `DisplayCase.tsx`: replace `onClick` by `onPointerDown` (call `e.stopPropagation()`, `setPointerCapture`-equivalent not available on R3F meshes, so also listen on `window` for `pointerup`/`pointercancel`/`blur`), `onPointerOut` ends the hold. A click on an awake case still calls `wakeCase` (visit), only stone cases use the hold. Touch drag: the canvas already scrolls the walk, so a `pointermove` beyond 12 px from the start cancels the hold.
- `WakeButton.tsx`: for stone cases the button handles `onKeyDown` (Space/Enter, `!e.repeat`, `preventDefault`) and `onKeyUp`/`onBlur`, plus pointer events for mouse and touch. Label: "Hold Space or Enter to awaken: {animal}". It renders a `role="progressbar"` span. For awake cases it stays a normal click button ("Visit").
- A screen reader user who cannot hold a key: out of scope, noted in open questions (a "hold" alternative such as a toggle is a later decision).

### `src/awaken/caseProgress.ts` and `timeline.ts`

- `caseProgress` for a stone case returns `{ ...NONE, cracks: holdProgress(caseId) }`.
- `timeline.ts`: remove the crack step. `GLASS.start = GLIDE_END`, so the order is glide (cracks held at 1), glass 1 s, shatter 2 s, gather 2.5 s. `wakeProgress(t)` returns `cracks: 1` for all t. `WAKE_END` becomes 7. Header comment updated. `awake.t` timings that use `WAKE_END` follow automatically.
- The crack shader/texture reads `progress.cracks` as before, so it needs no change (verify in `src/scene`).

### `src/awaken/holdTone.ts`

Web Audio, same context as `ambience.ts`. One sine oscillator (about 220 Hz rising to 440 Hz) plus a gain node. `setHoldTone(progress, holding)` each frame. Gain ramps with `linearRampToValueAtTime`, minimum 0.15 s attack and 0.3 s release, peak 0.05 (soft). Does nothing when sound is off or muted (`useSoundEnabled` source of truth). No file asset, so no `CREDITS.md` entry.

### `src/ui/HoldHint.tsx` + CSS

Shown when `stage >= hall`, a stone case is near (`nearestCase`), no hold active, and no case has ever been awakened this visit. Fades with CSS opacity transition (1.2 s). `aria-live="polite"`.

### `wake.ts`

```ts
const raw = loadWakeLine(def.animal, import.meta.env.DEV)
const text = raw ? fillName(raw, getVisitorName()) : null
```
If `text` is empty, no line.

### `animals.json`

Only the snow leopard `wakeLine.en` changes: `"{name}... you came for me."`. The `TODO` guard in `loadWakeLine` still works (a `TODO` line is never shown to visitors). Other animals unchanged.

## Data Models

| Name | Type | Where |
|---|---|---|
| Visitor name | `string \| null`, 1 to 20 code points | `visitorName.ts`, `localStorage["ghosts.visitorName"]` |
| Hold progress | `number` in [0,1] per case id | `holdStore.ts` |
| Hold state | `{ progress, done }` | `holdModel.ts` |

## Correctness Properties

1. **Name safe**: for any input string, `sanitizeName` output contains none of `<`, `>`, `&`, control characters, has at most 20 code points, has no leading/trailing space, and is idempotent.
2. **Fill total**: for any template and name, `fillName` never throws, never leaves `{name}` in the output, and with a name every `{name}` becomes exactly that name.
3. **Fill natural**: without a name, "Follow me, {name}." gives "Follow me." and "{name}... you came for me." gives "You came for me."
4. **Bounds**: for any sequence of `(holding, dt)` pairs, `0 <= progress <= 1`.
5. **No wake on release**: `done` is only set by a step with `holding === true` and progress reaching 1. A sequence that holds for less than 1.6 s in total, in any pattern with releases, never reaches `done` (healing only removes progress).
6. **Once**: `done` flips from false to true at most once per hold, so `startAwake` is called at most once.
7. **Storage safe**: with a throwing `localStorage`, get/set/remove never throw and the in-memory name still works.

Property 5 note: total hold time of 1.6 s with interleaved healing never completes, because healing subtracts. Completion needs net progress 1.

## Error Handling

- `localStorage` missing or throwing: in-memory name, no message.
- Pointer lost (tab switch, `blur`, `pointercancel`, device rotation): treated as release.
- Frame stall: dt clamped to 0.1 s (a stall of one second counts as 0.1 s of hold).
- Hold on a case while another case is awakening: ignored.
- Unmount of the hall or a room opening mid-hold: `cancelAllHolds()`.
- Name containing `{name}` or `$&`: inserted literally.

## Testing Strategy

Node test runner, no DOM, no real storage, no timers. New files:

- `tests/sanitizeName.test.ts`: examples from R8.1 plus a seeded random fuzz (use `seededRandom` from `src/utils/random.ts`) checking property 1.
- `tests/fillName.test.ts`: R8.2 examples, fuzz for property 2.
- `tests/visitorName.test.ts`: fake storage that throws, fake with tampered value `"<b>Ann</b>"`.
- `tests/hold.test.ts`: property 4 and 5 with exhaustive step patterns (hold/release in 0.1 s slices over 3 s, like the sequence generator in `tests/awaken.test.ts`), the exact 1.6 vs 1.59 boundary (use 16 slices of 0.1 and 15 slices), once-only completion, repeat-key guard (the store ignores `beginHold` when already holding the same case), `holdStore` + a spy `onComplete` + `awake` untouched for early release (`getPhase` stays `stone`, `awake.active` stays `null`).
- Update `tests/awaken.test.ts` for the shorter timeline (R8.5).

Manual checks: Chrome and Safari, a touch device, keyboard only, sound off, sound on (tone rises and fades), reduced motion.
