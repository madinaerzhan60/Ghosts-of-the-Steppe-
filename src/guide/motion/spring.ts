// Small physics helpers for Üki's secondary motion (ear tufts, tail feathers, lantern).
// Pure functions on plain objects: no DOM, no React.

export type Spring = { x: number; v: number }

const MAX_STEP = 1 / 120

/** Damped spring toward `target` (semi-implicit Euler, sub-stepped so large frames stay stable). */
export function springStep(s: Spring, target: number, stiffness: number, damping: number, dt: number): void {
  let left = Math.min(dt, 0.1)
  while (left > 1e-9) {
    const h = Math.min(left, MAX_STEP)
    const a = stiffness * (target - s.x) - damping * s.v
    s.v += a * h
    s.x += s.v * h
    left -= h
  }
}

/** Angle (radians) and angular speed of a hanging pendulum. Positive angle swings the bob toward -x. */
export type Pendulum = { a: number; w: number }

export type PendulumParams = {
  /** Natural angular frequency, rad/s (sqrt(g / length)). */
  omega: number
  /** Damping ratio: 0 swings forever, 1 never overshoots. */
  zeta: number
  /** String length in the same units as the pivot acceleration. */
  length: number
}

/**
 * Pendulum whose pivot accelerates horizontally by `ax` (units/s², +x = right).
 * When the pivot speeds up to the right the bob lags to the left, so the angle becomes positive.
 */
export function pendulumStep(p: Pendulum, ax: number, params: PendulumParams, dt: number): void {
  let left = Math.min(dt, 0.1)
  while (left > 1e-9) {
    const h = Math.min(left, MAX_STEP)
    const acc =
      -params.omega * params.omega * Math.sin(p.a) -
      2 * params.zeta * params.omega * p.w +
      (ax / params.length) * Math.cos(p.a)
    p.w += acc * h
    p.a += p.w * h
    left -= h
  }
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** Frame-rate independent exponential approach: `lambda` is 1/seconds. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt)
}
