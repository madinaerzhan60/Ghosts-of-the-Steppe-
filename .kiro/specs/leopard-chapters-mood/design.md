# Design Document

## Overview

Both effects follow the room's existing split: pure logic in small files that Node can test (`chapterTimeline.ts`, `skyMood.ts`, a new reducer phase), a module-level "live" object that the director writes and the scene reads, and thin R3F components.

```mermaid
flowchart TD
    DR["DecisionRoom (director)"] -->|dispatch| RF["roomFlow.ts (+ phase 'title')"]
    RF -->|phase, choices| DR
    DR -->|timer: advance after titleTotalSeconds| RF
    DR -->|season index| CT["ChapterTitle.tsx / ChapterTitleFade.tsx"]
    CT --> TL["chapterTimeline.ts (pure)"]
    CT --> TC["textCanvas.ts + sampling (cached)"]
    DR -->|decide(choices).leopard| MT["moodTarget (RoomScene prop)"]
    MT --> RD["RoomDirector: damp moodLive"]
    RD --> ML["skyLive.ts: { mood }"]
    ML --> SG["SkyGradient: uniforms from skyMood(mood)"]
    SM["skyMood.ts (pure)"] --> SG
    AN["animalColor('snow-leopard')"] --> CT
    P["palette.ts"] --> SM
```

## Flow change (`roomFlow.ts`)

```ts
export type Phase = 'prologue' | 'title' | 'choosing' | 'reacting' | 'epilogue' | 'bridge' | 'ending'
```
- `continue` in `prologue` gives `title`. `continue` in `reacting` gives `title` if `choices.length < DECISION_COUNT`, else `epilogue`.
- `advance` in `title` gives `choosing`. Existing `advance` rules for `epilogue` and `bridge` stay.
- `choose` outside `choosing` and `continue` outside `prologue`/`reacting` return the same flow object (existing "ignore" style).
- The season index during `title` is `flow.choices.length`. In `DecisionRoom`, `index` currently is `choices.length` for `choosing`, and `choices.length - 1` otherwise. For `title` it must be `choices.length`, so the expression becomes `flow.phase === 'choosing' || flow.phase === 'title' ? flow.choices.length : flow.choices.length - 1`.

## Chapter title

### `chapterTimeline.ts` (pure)

```ts
export const GATHER_S = 1.2
export const HOLD_S = 1.5
export const DISSOLVE_S = 1.0
export const FADE_S = 1.0                    // reduced motion, each side

export type TitleFrame = { gather: number; dissolve: number; fade: number }
export function titleFrame(t: number, reduced: boolean): TitleFrame
export function titleTotalSeconds(reduced: boolean): number   // 3.7 or 3.5
```
- `t` is sanitized: non-finite gives 0, negative gives 0.
- Normal: `gather = smooth(t / 1.2)`; `dissolve = smooth((t - 2.7) / 1.0)`; `fade` unused (1).
- Reduced: `gather = 1`, `dissolve = 0`; `fade = smooth(t / 1.0) * (1 - smooth((t - 2.5) / 1.0))`. Total 1.0 + 1.5 + 1.0 = 3.5.
- All outputs clamped to [0, 1]. `smooth(x) = x*x*(3-2x)` on clamped x.

### `ChapterTitle.tsx` (particles)

Same technique as `TitleParticles.tsx`, but a separate component, because that one is tied to the opening (ground fog start positions, `palette.moon`, `loadOpeningFonts`). Shared pieces reused as they are:
- `drawTextCanvas` and `FONT` are reused as they are.
- The pixel sampling loop is duplicated inside `ChapterTitle.tsx`. `TitleParticles.tsx` and the rest of `src/opening/` are not touched (owner decision).
- Start positions: a wide, soft cloud around the title position (x ±6, y ±2, z ±3) instead of fog, since the title hangs in the sky, and a gentle rise from below the title (`y - 2`).
- Shader: the `TitleParticles` shader, with `uColor` from `animalColor('snow-leopard')`, size 0.03, additive blending, `depthWrite: false`, `renderOrder` 4.
- Props: `{ text: string; width: number; position: Vector3; startedAt: RefObject<number> }`. Each frame: `t = clock.elapsedTime - startedAt`, `titleFrame(t, false)` writes `uGather` and `uDissolve`. The shader itself is unchanged.
- Points: `Math.min(TITLE_POINTS, candidates)`.
- Fonts: `document.fonts.load('96px Forum', text)` wrapped in `use()` with a caught promise, like `loadOpeningFonts`.
- Cache: a `Map<string, {target, start, rnd}>` keyed by text and width; geometry disposed on unmount.
- `useFrame` stops writing once `t > total`; the component is unmounted by the director when the phase leaves `title`.

### `ChapterTitleFade.tsx` (reduced motion)

A single textured quad (`CanvasTexture` from `drawTextCanvas`, tinted with the animal color, additive, `toneMapped={false}`) with opacity `fade` from `titleFrame(t, true)`. A faint blurred copy behind gives the glow (second quad, 1.04 scale, 0.4 opacity). No movement.

### Placement

`LAYOUT.title = { x, y, z, width }` in `slopeShape.ts`, chosen so the title sits in the sky above the far ridge, centered, about 9 m wide, clear of the leopard rock and the cards (cards are DOM at the bottom). Exact numbers are tuned in the browser (task 3.4). Both components use it.

### Director (`DecisionRoom.tsx`)

- On entering `title`: record `titleStart` (clock time passed through a small module `chapterLive.ts`: `{ startedAt: number; season: number | null }`). A `setTimeout(dispatch advance, titleTotalSeconds(REDUCED_MOTION) * 1000)` is set, and cleared on cleanup (same pattern as the cub and epilogue timers).
- Skip (Escape key or button): sets `chapterLive.skipAt`, shortens the dissolve to 0.6 s (the timeline reads `skipAt` and runs `dissolve` from there), and dispatches `advance` after 0.6 s. In reduced motion it fades out over 0.6 s.
- Renders `<ChapterTitle>` or `<ChapterTitleFade>` inside `RoomScene` when `chapterLive.season !== null`.
- A visually hidden `<p aria-live="polite" className="room-sr">` announces the season name at the start.

`DecisionCards` gets `key={index}` as today and mounts after `title`.

## Sky mood

### `skyMood.ts` (pure)

```ts
export type Rgb = readonly [number, number, number]       // 0..1, sRGB as three's Color stores hex
export type SkyColors = { top: Rgb; mid: Rgb; horizon: Rgb }

export const moodFromLeopard = (leopard: number): number   // clamp((leopard - 0.5) * 2, -1, 1), NaN gives 0
export function skyColors(mood: number): SkyColors
export const MOOD_MAX_BLEND = 0.85
```
Hex values come from `palette.ts` (parsed by a tiny `hexToRgb`, no `three` import, so tests run in Node).

Each band follows a path of palette colors, sampled at `s = |mood| * MOOD_MAX_BLEND`:

| Band | Neutral (s = 0) | Warm path (mood > 0) | Cold path (mood < 0) |
|---|---|---|---|
| top | `skyTop` | `skyTop` to `skyMid` | `skyTop` to `background` |
| mid | `skyMid` | `skyMid` to mix(`skyMid`, `ghost`, 0.35) | `skyMid` to `ridgeNear` |
| horizon | `skyHorizon` | `skyHorizon` to `skyMid` (at s = 0.45) to `cityHaze` | `skyHorizon` to `ridgeFar` |

The warm horizon goes through violet because a straight teal-to-gold line passes through a grey-green. Every path is piecewise linear, so it is continuous and monotonic along each segment. Mood 0 returns the neutral values untouched.

Check against the rules: cold results lie on lines between palette colors that all have blue >= red and blue >= green, except the `skyHorizon` teal (`#1f6f78`: blue 0x78 >= green 0x6f, ok). Warm uses gold, which is a palette color, so no new color appears.

### Live value and easing

`src/room/skyLive.ts`: `export const skyLive = { mood: 0 }`.

In `RoomDirector`:
```ts
const MOOD_RATE = 1.0   // 95% in ln(20)/1.0 = 3.0 s
skyLive.mood = MathUtils.damp(skyLive.mood, moodFromLeopard(target.leopard), MOOD_RATE, dt)
```
`target` is the instant `decide(choices)` state, so the sky eases on its own clock (not on top of the 4 s `roomLive.leopard` easing, which would double-ease). The reduced-motion `SPEED` branch is not applied to this line (R4.11).

On room unmount, `skyLive.mood` resets to 0 so the opening world and the next visit start neutral.

### `SkyGradient.tsx`

Adds an optional prop `live?: { mood: number }`. Without it nothing changes (the opening world passes nothing and keeps its static colors). With it, `useFrame` converts `skyColors(live.mood)` into the existing three `Color` uniform objects with `setRGB` (no allocations). Only when the mood changed by more than 1e-4 since the last frame, so idle frames cost nothing.

`RoomScene` passes `live={skyLive}`.

## Data and content

- No new content strings except the optional Skip label, `ROOM_TEXT.skipTitle` ("Skip") in `room.en.json`. The existing `skip` string may be reused.
- No animal facts change, so `facts.md` is not affected.

## Correctness properties

1. **Timeline bounds**: for any `t` (any number), `gather`, `dissolve`, `fade` in [0, 1].
2. **Hold is exact**: `gather` first equals 1 at t = 1.2 and `dissolve` first exceeds 0 after t = 2.7. The difference is 1.5 s.
3. **Mood bounds**: `moodFromLeopard` in [-1, 1] for any input, 0 for `NaN`.
4. **Neutral identity**: `skyColors(0)` deep-equals the palette colors.
5. **Continuity**: `|skyColors(a) - skyColors(b)|` per channel is at most `0.6 * |a - b|`, so small mood steps give small color steps (Lipschitz).
6. **Never grey or black**: cold colors satisfy blue >= red and blue >= green; the sum of channels is above a minimum (0.08) at all moods.
7. **Frame-rate independence**: damp over 3 s gives the same value at 30, 60, 120 FPS within 1%.
8. **Flow**: `title` is entered exactly four times in a full run and never lets `choose` through.

## Error handling

- Font fails to load: sampling uses the fallback font; the title still shows.
- Canvas 2D not available or zero candidate pixels: no title is drawn, and the director's timer still advances (the story is never blocked by the title).
- Room unmounts mid-title: timers cleared, `chapterLive.season = null`, `skyLive.mood = 0`.
- Visitor restarts during a title: `restart` resets the flow; the effect cleanup clears the timer.
- Two quick `advance` dispatches (timer plus Skip): the second is ignored by the reducer (phase is already `choosing`).

## Testing strategy

New files (Node test runner, same style as `tests/decisions.test.ts`):
- `tests/chapterTimeline.test.ts`: properties 1 and 2, totals 3.7 and 3.5, monotonic segments, seeded random `t` fuzz including `NaN`, `Infinity`, negatives.
- `tests/skyMood.test.ts`: properties 3 to 6, all 31 `decide` outcomes (reuse the generator from `decisions.test.ts`), 1,000-step continuity sweep.
- `tests/skyEasing.test.ts`: property 7 (30/60/120 FPS), 94 to 96% after 3 s, no overshoot. `MathUtils.damp` is imported from `three` (pure function, works in Node); if that import is a problem for the runner, the formula `lerp(x, y, 1 - exp(-lambda * dt))` is tested directly.
- `tests/roomFlow.test.ts`: updated for `title` (R6.4).

Manual checks: all four seasons in Chrome and Safari; Light mode (`?light=1`); reduced motion on (OS setting); sound off; Skip and Escape; restart from the ending; a protective run (warm) and a harmful run (cold) compared side by side; confirm the title never overlaps the leopard or cards at 1280x720 and on a phone.
