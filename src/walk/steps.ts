// Pure logic for walking one stop at a time. No DOM, no React, no clock of its own:
// the caller passes the time, so the same input always gives the same result.

/** Positions closer than this (pages) count as "at the same stop". */
export const STOP_EPSILON = 0.05
/** After one move the wheel and touch are ignored for this long (trackpad inertia). */
export const STEP_LOCK_MS = 900
/** Wheel events closer together than this belong to the same gesture. */
export const TAIL_GAP_MS = 100
/** Wheel movements smaller than this (pixels) are noise. */
export const MIN_WHEEL_DELTA = 4

export type Direction = 1 | -1

/**
 * The stop next to `current` in one direction, within [min, max]. Never skips a stop:
 * it is always the closest stop in that direction. When there is none (or it lies outside
 * the limits) the walk stays where it is.
 */
export function adjacentStop(
  stops: readonly number[],
  current: number,
  dir: Direction,
  min = -Infinity,
  max = Infinity,
): number {
  if (!Number.isFinite(current)) return current
  let best: number | undefined
  for (const s of stops) {
    if (!Number.isFinite(s)) continue
    if (dir === 1 && s > current + STOP_EPSILON && (best === undefined || s < best)) best = s
    if (dir === -1 && s < current - STOP_EPSILON && (best === undefined || s > best)) best = s
  }
  if (best === undefined || best < min - STOP_EPSILON || best > max + STOP_EPSILON) return current
  return best
}

/** Index of the stop nearest to `pages` (-1 when there are no stops). */
export function nearestStopIndex(stops: readonly number[], pages: number): number {
  let best = -1
  for (let i = 0; i < stops.length; i++) {
    if (best === -1 || Math.abs(stops[i]! - pages) < Math.abs(stops[best]! - pages)) best = i
  }
  return best
}

/**
 * Turns a stream of wheel / swipe events into at most one step per gesture.
 * After a step it ignores everything for `lockMs`. When the lock is over it still ignores
 * a stream of events that keeps coming without growing: that is inertia, not a new push.
 */
export type StepGate = { accept: (now: number, magnitude: number) => boolean }

export function createStepGate(lockMs: number = STEP_LOCK_MS): StepGate {
  let lockedUntil = -Infinity
  let lastEvent = -Infinity
  let lastMagnitude = 0
  return {
    accept(now, magnitude) {
      const gap = now - lastEvent
      const previous = lastMagnitude
      lastEvent = now
      lastMagnitude = magnitude
      if (now < lockedUntil) return false
      if (gap < TAIL_GAP_MS && magnitude <= previous) return false
      lockedUntil = now + lockMs
      return true
    },
  }
}

/** The direction of a wheel / swipe movement: positive = forward. Tiny or invalid movements give 0. */
export function directionOf(delta: number, min = MIN_WHEEL_DELTA): Direction | 0 {
  if (!Number.isFinite(delta) || Math.abs(delta) < min) return 0
  return delta > 0 ? 1 : -1
}
