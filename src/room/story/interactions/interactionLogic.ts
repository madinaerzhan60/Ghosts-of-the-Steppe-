import { loadAnimals } from '../../../content/loadAnimals.ts' // with extension: the tests run it in Node
import type { Fact } from '../../../content/types.ts'

/**
 * The small interactions of the animal stories, as pure rules (no DOM, no React, no clock), so the
 * components only draw and the tests can check when each one is complete.
 */

export type InteractionKind = 'memory' | 'heartbeat' | 'sea'

export type InteractionDef = {
  kind: InteractionKind
  /**
   * true: the caption plays first, then the interaction, then the story goes on to the next scene.
   * false: the interaction comes first and the caption continues after it.
   */
  captionFirst: boolean
}

const BY_SCENE: Record<string, InteractionDef> = {
  '12-tiger-gone': { kind: 'memory', captionFirst: false },
  '22-saiga-almost-gone': { kind: 'heartbeat', captionFirst: true },
  '32-seal-danger': { kind: 'sea', captionFirst: true },
}

export function interactionFor(sceneId: string): InteractionDef | null {
  return Object.hasOwn(BY_SCENE, sceneId) ? BY_SCENE[sceneId]! : null
}

export const INTERACTION_SCENES: readonly string[] = Object.keys(BY_SCENE)

const clamp01 = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0))
const smooth = (x: number) => {
  const k = clamp01(x)
  return k * k * (3 - 2 * k)
}

export type Pt = { x: number; y: number }
export type Viewport = { w: number; h: number }

/**
 * Where a point of a picture (u, v from 0 to 1, from the top left) lands on a screen of w x h px,
 * when the picture fills the screen like CSS `object-fit: cover` (centred, cropped, never stretched).
 */
export function coverPoint(u: number, v: number, imageAspect: number, vp: Viewport): Pt {
  const screen = vp.w / Math.max(1, vp.h)
  const a = imageAspect > 0 ? imageAspect : 1
  const shownW = screen > a ? vp.w : vp.h * a
  const shownH = screen > a ? vp.w / a : vp.h
  return { x: vp.w / 2 + (u - 0.5) * shownW, y: vp.h / 2 + (v - 0.5) * shownH }
}

// ---------------------------------------------------------------- tiger: the last memory

/** The lantern's soft circle is this share of the screen's longer side, across. */
export const MEMORY_DIAMETER = 0.22
/** The screen is tracked on a coarse grid: a cell counts as seen once the lantern has been over it. */
export const MEMORY_COLS = 12
export const MEMORY_ROWS = 8
/** Seeing this share of the picture is enough. */
export const MEMORY_GOAL = 0.6
/** Then the circle slowly closes and the past fades away, seconds. */
export const MEMORY_CLOSE_SECONDS = 2.4

export type MemoryState = { seen: readonly boolean[] }
export const MEMORY_START: MemoryState = { seen: Array.from({ length: MEMORY_COLS * MEMORY_ROWS }, () => false) }

/** Radius of the lantern's circle on this screen, px. */
export const memoryRadius = (vp: Viewport): number => (MEMORY_DIAMETER * Math.max(vp.w, vp.h)) / 2

/** The lantern is at `p`: every cell whose centre is well inside the circle is seen. Unchanged state if nothing new. */
export function memoryLight(state: MemoryState, p: Pt, vp: Viewport): MemoryState {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !(vp.w > 0) || !(vp.h > 0)) return state
  const r = memoryRadius(vp) * 0.8 // the soft edge does not count
  let seen: boolean[] | null = null
  for (let row = 0; row < MEMORY_ROWS; row++) {
    for (let col = 0; col < MEMORY_COLS; col++) {
      const i = row * MEMORY_COLS + col
      if (state.seen[i]) continue
      const cx = ((col + 0.5) / MEMORY_COLS) * vp.w
      const cy = ((row + 0.5) / MEMORY_ROWS) * vp.h
      if (Math.hypot(cx - p.x, cy - p.y) <= r) {
        seen ??= state.seen.slice()
        seen[i] = true
      }
    }
  }
  return seen ? { seen } : state
}

/** The lantern moved from `a` to `b`: everything along the way is seen too (a fast move leaves no gaps). */
export function memorySweep(state: MemoryState, a: Pt, b: Pt, vp: Viewport): MemoryState {
  const step = Math.max(4, memoryRadius(vp) / 3)
  const n = Math.min(200, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step))
  let s = state
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 1 : i / n
    s = memoryLight(s, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, vp)
  }
  return s
}

export const memoryProgress = (s: MemoryState): number => s.seen.filter(Boolean).length / s.seen.length
export const memoryComplete = (s: MemoryState): boolean => memoryProgress(s) >= MEMORY_GOAL

/**
 * For the keyboard (and the "Move the lantern" button): stops in a slow zig-zag over the picture.
 * Each press walks the lantern to the next one; going through all of them completes the memory.
 */
export function memoryKeyPath(vp: Viewport): Pt[] {
  const rows = [0.2, 0.42, 0.64, 0.86]
  const cols = [0.1, 0.36, 0.64, 0.9]
  return rows.flatMap((y, r) => (r % 2 ? [...cols].reverse() : cols).map((x) => ({ x: x * vp.w, y: y * vp.h })))
}

/** While the memory closes: the circle's radius (from `radius` to 0) and the past's opacity (1 to 0), `t` seconds in. */
export function memoryClosing(t: number, radius: number): { radius: number; past: number } {
  const k = smooth(t / MEMORY_CLOSE_SECONDS)
  return { radius: radius * (1 - k), past: 1 - k }
}

// ---------------------------------------------------------------- saiga: the heartbeat of the steppe

/** Eight heartbeats bring the steppe back to life. */
export const HEARTBEATS = 8
/** Taps closer together than this count once (a double tap, a key held down). */
export const HEART_MIN_GAP_MS = 220
/** Where her heart is, in the picture (u, v from the top left): the still and the video's first frame are framed differently. */
export const HEART_POINT = { still: { u: 0.43, v: 0.4 }, poster: { u: 0.41, v: 0.39 } } as const
/** After the last beat the counter climbs to the record number in this many seconds. */
export const COUNT_SECONDS = 2.2

export type HeartState = { beats: number; lastAt: number | null }
export const HEART_START: HeartState = { beats: 0, lastAt: null }

/** A tap at `nowMs`: one more beat, unless it is too soon after the last one or all eight are done. */
export function heartBeat(state: HeartState, nowMs: number): HeartState {
  if (!Number.isFinite(nowMs) || state.beats >= HEARTBEATS) return state
  if (state.lastAt !== null && nowMs - state.lastAt < HEART_MIN_GAP_MS) return state
  return { beats: state.beats + 1, lastAt: nowMs }
}

export const heartComplete = (s: HeartState): boolean => s.beats >= HEARTBEATS
/** 0 (grey, 22) .. 1 (alive, 23): one equal step per beat. */
export const aliveMix = (s: HeartState): number => clamp01(s.beats / HEARTBEATS)
/** How loud the hooves are: silent at the first beat, growing to full with the last. */
export const hoofLevel = (s: HeartState): number => clamp01((s.beats - 1) / (HEARTBEATS - 1))

/** The record population in millions, read from the saiga's 2025 fact in animals.json ("... a record 4.1 million."). */
export function recordFact(): { fact: Fact; millions: number } | null {
  const saiga = loadAnimals().find((a) => a.id === 'saiga')
  const fact = saiga?.facts.find((f) => f.year === 2025)
  const match = fact?.text.en.match(/(\d+(?:\.\d+)?)\s*million/i)
  if (!fact || !match) return null
  const millions = Number(match[1])
  return Number.isFinite(millions) && millions > 0 ? { fact, millions } : null
}

/** "2.3 million": the counter climbs and ends exactly on the fact's own number (never shown early). */
export function recordCounterText(progress: number, millions: number): string {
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
