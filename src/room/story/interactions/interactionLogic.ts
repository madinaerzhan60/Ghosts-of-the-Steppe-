import { loadAnimals } from '../../../content/loadAnimals.ts' // with extension: the tests run it in Node
import type { Fact } from '../../../content/types.ts'

/**
 * The small interactions of the animal stories, as pure rules (no DOM, no React, no clock), so the
 * components only draw and the tests can check when each one is complete.
 */

export type InteractionKind = 'lantern' | 'herd' | 'sea'

export type InteractionDef = {
  kind: InteractionKind
  /**
   * true: the caption plays first, then the interaction, then the story goes on to the next scene.
   * false: the interaction comes first and the caption continues after it.
   */
  captionFirst: boolean
}

const BY_SCENE: Record<string, InteractionDef> = {
  '13-tiger-return': { kind: 'lantern', captionFirst: false },
  '23-saiga-back': { kind: 'herd', captionFirst: false },
  '32-seal-danger': { kind: 'sea', captionFirst: true },
}

export function interactionFor(sceneId: string): InteractionDef | null {
  return Object.hasOwn(BY_SCENE, sceneId) ? BY_SCENE[sceneId]! : null
}

export const INTERACTION_SCENES: readonly string[] = Object.keys(BY_SCENE)

const clamp01 = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0))

// ---------------------------------------------------------------- tiger: hold the lantern

/** Holding the lantern this long (seconds) lights the tigress completely. */
export const LANTERN_HOLD_SECONDS = 3
/** Without the lantern the fog comes back slowly: this much light is lost per second. */
export const LANTERN_FADE_PER_SECOND = 0.12

/** `light` is 0 (dark fog) to 1 (the tigress fully seen). */
export type LanternState = { light: number }

export const LANTERN_START: LanternState = { light: 0 }

/** One step of `dt` seconds. Light grows while held, drains slowly after the release. Bad time steps change nothing. */
export function lanternStep(state: LanternState, dt: number, holding: boolean): LanternState {
  if (!Number.isFinite(dt) || dt <= 0) return state
  const step = Math.min(dt, 0.1) // a long frame never skips the light
  const light = holding
    ? state.light + step / LANTERN_HOLD_SECONDS
    : state.light - step * LANTERN_FADE_PER_SECOND
  return { light: clamp01(Math.round(light * 1e9) / 1e9) }
}

export const lanternComplete = (s: LanternState): boolean => s.light >= 1

// ---------------------------------------------------------------- saiga: bring the herd back

/** This many saigas fill the screen and complete the interaction. */
export const HERD_TARGET = 60
/** Distance along the pointer path between two saigas, px. */
export const HERD_SPACING = 38
/** A single pointer event adds at most this many saigas (a fast flick cannot fill the screen). */
export const HERD_MAX_PER_MOVE = 4

export type Pt = { x: number; y: number }
export type Runner = { x: number; y: number; /** 1 = runs right, -1 = runs left */ dir: 1 | -1; size: number }
export type HerdState = { last: Pt | null; runners: readonly Runner[] }

export const HERD_START: HerdState = { last: null, runners: [] }

/** A size between 0.8 and 1.2 that is the same for the same index (no random numbers in the rules). */
export function runnerSize(index: number): number {
  const v = Math.sin((index + 1) * 12.9898) * 43758.5453
  return 0.8 + 0.4 * (v - Math.floor(v))
}

/** The pointer is now at `p` (pressed). Saigas appear every HERD_SPACING px along the path and stay. */
export function herdStep(state: HerdState, p: Pt): HerdState {
  if (state.runners.length >= HERD_TARGET) return state
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return state
  if (!state.last) return { last: p, runners: state.runners }
  const dx = p.x - state.last.x
  const dy = p.y - state.last.y
  const dist = Math.hypot(dx, dy)
  const n = Math.min(HERD_MAX_PER_MOVE, Math.floor(dist / HERD_SPACING), HERD_TARGET - state.runners.length)
  if (n <= 0) return state
  const runners = [...state.runners]
  const dir: 1 | -1 = dx >= 0 ? 1 : -1
  for (let i = 1; i <= n; i++) {
    const t = (i * HERD_SPACING) / dist
    runners.push({ x: state.last.x + dx * t, y: state.last.y + dy * t, dir, size: runnerSize(runners.length) })
  }
  // Move the anchor along the path by what was used; the rest of the distance counts for the next move.
  const used = (n * HERD_SPACING) / dist
  return { last: { x: state.last.x + dx * used, y: state.last.y + dy * used }, runners }
}

/** The pointer was lifted: the next press starts a new path (no saigas between the two). */
export const herdLift = (state: HerdState): HerdState => (state.last ? { ...state, last: null } : state)

export const herdProgress = (state: HerdState): number => clamp01(state.runners.length / HERD_TARGET)
export const herdComplete = (state: HerdState): boolean => state.runners.length >= HERD_TARGET

/**
 * A keyboard press adds a row of saigas running across the screen, a little lower each time.
 * It goes through `herdStep`, so the rules are the same as for dragging.
 */
export function herdKeyRow(state: HerdState, press: number, width: number, height: number): HerdState {
  const y = height * (0.3 + 0.12 * (press % 5))
  const step = Math.max(HERD_SPACING, (width * 0.9) / 12)
  let s = herdStep(herdLift(state), { x: width * 0.05, y })
  for (let x = width * 0.05 + step; x <= width * 0.95; x += step) s = herdStep(s, { x, y })
  return herdLift(s)
}

/** The record population in millions, read from the saiga's 2025 fact in animals.json ("... a record 4.1 million."). */
export function recordFact(): { fact: Fact; millions: number } | null {
  const saiga = loadAnimals().find((a) => a.id === 'saiga')
  const fact = saiga?.facts.find((f) => f.year === 2025)
  const match = fact?.text.en.match(/(\d+(?:\.\d+)?)\s*million/i)
  if (!fact || !match) return null
  const millions = Number(match[1])
  return Number.isFinite(millions) && millions > 0 ? { fact, millions } : null
}

/** "2.3 million": the counter climbs with the herd and ends exactly on the fact's own number. */
export function herdCounterText(progress: number, millions: number): string {
  const p = clamp01(progress)
  const value = p >= 1 ? millions : Math.floor(millions * p * 10) / 10
  return `${value.toFixed(1)} million`
}

// ---------------------------------------------------------------- seal: clean the sea

export const BLOB_COUNT = 5

export type SeaState = { removed: readonly boolean[] }
export const SEA_START: SeaState = { removed: Array.from({ length: BLOB_COUNT }, () => false) }

/** Removes blob `index`. Removing it twice, or a blob that does not exist, changes nothing. */
export function seaRemove(state: SeaState, index: number): SeaState {
  if (!Number.isInteger(index) || index < 0 || index >= BLOB_COUNT || state.removed[index]) return state
  const removed = state.removed.slice()
  removed[index] = true
  return { removed }
}

export const seaCount = (s: SeaState): number => s.removed.filter(Boolean).length
/** 0 (dark water) to 1 (all clean): each removed blob makes the scene a fifth brighter. */
export const seaBrightness = (s: SeaState): number => seaCount(s) / BLOB_COUNT
export const seaComplete = (s: SeaState): boolean => seaCount(s) >= BLOB_COUNT

/** Where each blob floats, as a share of the screen, and how big it is (px). */
export const BLOBS: ReadonlyArray<{ x: number; y: number; size: number; drift: number }> = [
  { x: 0.16, y: 0.6, size: 120, drift: 7 },
  { x: 0.33, y: 0.7, size: 96, drift: 9 },
  { x: 0.5, y: 0.55, size: 130, drift: 8 },
  { x: 0.68, y: 0.68, size: 104, drift: 10 },
  { x: 0.84, y: 0.58, size: 112, drift: 6 },
]
