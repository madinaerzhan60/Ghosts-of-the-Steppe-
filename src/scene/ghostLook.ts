/**
 * How a ghost picture in its case looks, as pure numbers (no three.js), so the tests can check it.
 * Unlit: a faint presence. Lit: fully there. It floats 2 cm up and down every 4 seconds.
 */

/** Opacity of the ghost while its case is not lit. */
export const UNLIT_OPACITY = 0.15
/** How high the ghost floats above its rest position, metres (2 cm up and down). */
export const FLOAT_AMPLITUDE = 0.02
/** One float, up and back down, seconds. */
export const FLOAT_PERIOD = 4

const clamp01 = (x: number) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0)

/** 0.15 while the case is dark, rising smoothly to 1 as it fills with light (`level` 0..1). */
export function ghostOpacity(level: number): number {
  const k = clamp01(level)
  return UNLIT_OPACITY + (1 - UNLIT_OPACITY) * k * k * (3 - 2 * k)
}

/** The float offset at time `t` seconds: a slow sine, 0 with reduced motion. */
export function ghostFloat(t: number, reduced: boolean): number {
  if (reduced || !Number.isFinite(t)) return 0
  return FLOAT_AMPLITUDE * Math.sin((2 * Math.PI * t) / FLOAT_PERIOD)
}
