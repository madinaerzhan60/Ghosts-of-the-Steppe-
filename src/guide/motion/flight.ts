// Üki's flight paths: smooth cubic Béziers in screen pixels, with a launch / cruise / glide / brake rhythm.
// Pure functions, no DOM.

import type { FlapMode } from './flap.ts'

export type Vec = { x: number; y: number }
export type Curve = { p0: Vec; p1: Vec; p2: Vec; p3: Vec }

export function cubicPoint(c: Curve, t: number): Vec {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const d = 3 * u * t * t
  const e = t * t * t
  return {
    x: a * c.p0.x + b * c.p1.x + d * c.p2.x + e * c.p3.x,
    y: a * c.p0.y + b * c.p1.y + d * c.p2.y + e * c.p3.y,
  }
}

/** Derivative of the curve with respect to t. */
export function cubicTangent(c: Curve, t: number): Vec {
  const u = 1 - t
  const a = 3 * u * u
  const b = 6 * u * t
  const d = 3 * t * t
  return {
    x: a * (c.p1.x - c.p0.x) + b * (c.p2.x - c.p1.x) + d * (c.p3.x - c.p2.x),
    y: a * (c.p1.y - c.p0.y) + b * (c.p2.y - c.p1.y) + d * (c.p3.y - c.p2.y),
  }
}

/** Approximate arc length by summing short chords. */
export function curveLength(c: Curve, steps = 24): number {
  let len = 0
  let prev = c.p0
  for (let i = 1; i <= steps; i++) {
    const p = cubicPoint(c, i / steps)
    len += Math.hypot(p.x - prev.x, p.y - prev.y)
    prev = p
  }
  return len
}

/**
 * A swooping path from `from` to `to`: it rises first (like a bird lifting off), then settles in
 * from above. The bulge grows with the distance and is capped.
 */
export function flightCurve(from: Vec, to: Vec): Curve {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const dist = Math.hypot(dx, dy)
  const lift = Math.min(dist * 0.22, 150)
  return {
    p0: { x: from.x, y: from.y },
    p1: { x: from.x + dx * 0.3, y: from.y + dy * 0.1 - lift },
    p2: { x: to.x - dx * 0.3, y: to.y - dy * 0.1 - lift * 0.45 },
    p3: { x: to.x, y: to.y },
  }
}

/** Seconds for a flight of `distance` pixels (slow and dreamy, never abrupt). */
export function flightDuration(distance: number): number {
  return Math.min(4.2, Math.max(1.5, distance / 420 + 1.1))
}

/** Position along the path from linear progress: starts and ends slowly. */
export function easeFlight(p: number): number {
  const t = Math.min(1, Math.max(0, p))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/** What the wings do at progress `p` (0..1) of a flight. */
export function flightMode(p: number): FlapMode {
  if (p < 0.2) return 'launch'
  if (p < 0.4) return 'cruise'
  if (p < 0.72) return 'glide'
  return 'brake'
}

/**
 * Bank (roll) angle in degrees for a horizontal velocity `vx` and acceleration `ax` (px/s, px/s²).
 * Leans into the direction of travel and a little more while speeding up. Positive = clockwise.
 */
export function bankAngle(vx: number, ax: number, maxDeg = 16): number {
  return maxDeg * Math.tanh(vx / 450 + ax / 2500)
}
