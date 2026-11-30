/** Small pure helpers for the story scene's parallax. */

export const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x)

/** Frame-rate independent smoothing factor: 0 (no move) .. 1 (arrive). `rate` is per second. */
export function smoothing(dt: number, rate: number): number {
  const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0
  return 1 - Math.exp(-rate * d)
}

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** A very slow wandering point around the centre (phones without tilt, or while waiting for it). Both 0..1. */
export function driftPoint(seconds: number): { x: number; y: number } {
  const t = Number.isFinite(seconds) ? seconds : 0
  return { x: 0.5 + 0.32 * Math.sin(t * 0.21), y: 0.5 + 0.26 * Math.sin(t * 0.17 + 1.3) }
}

/**
 * Device tilt (degrees) as a point in 0..1. gamma = left/right, beta = front/back
 * (about 45 when a phone is held to read). A tilt of 25 degrees reaches the edge.
 */
export function tiltToPoint(beta: number | null, gamma: number | null): { x: number; y: number } {
  const g = typeof gamma === 'number' && Number.isFinite(gamma) ? gamma : 0
  const b = typeof beta === 'number' && Number.isFinite(beta) ? beta - 45 : 0
  return { x: 0.5 + clamp(g / 25, -1, 1) * 0.5, y: 0.5 + clamp(b / 25, -1, 1) * 0.5 }
}
