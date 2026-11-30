/**
 * The velvet curtain over the finale window, as pure numbers: how open it is some time after the
 * last lantern was lit, and where each of its two panels hangs. No three.js, no clock.
 */

/** The curtains slide fully open in this many seconds. */
export const CURTAIN_OPEN_SECONDS = 2

/** One panel's width when closed, metres; the two meet in the middle. */
export const PANEL_WIDTH = 1.95
/** Open, a panel is gathered to this share of its width, against the wall. */
export const GATHERED = 0.3
/** Open, a panel's centre sits this far from the middle. */
export const OPEN_CENTER = 2.45

/** 0 closed .. 1 open, `elapsed` seconds after the unlock (negative or bad = closed). Eases in and out. */
export function curtainOpen(elapsed: number): number {
  if (!Number.isFinite(elapsed) || elapsed <= 0) return 0
  const k = Math.min(1, elapsed / CURTAIN_OPEN_SECONDS)
  return k * k * (3 - 2 * k)
}

/** Centre (x, from the middle; the left panel is the mirror image) and horizontal scale of a panel. */
export function panelPose(open: number): { center: number; scaleX: number } {
  const k = Math.min(1, Math.max(0, Number.isFinite(open) ? open : 0))
  const scaleX = 1 - (1 - GATHERED) * k
  return { center: PANEL_WIDTH / 2 + (OPEN_CENTER - PANEL_WIDTH / 2) * k, scaleX }
}
