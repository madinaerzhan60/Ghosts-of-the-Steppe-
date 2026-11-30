// Üki's blinking: one blink every 3–6 seconds, sometimes two in a row. Pure state machine.

export const BLINK_MIN_S = 3
export const BLINK_MAX_S = 6
/** The lids take 120 ms to close. */
export const BLINK_CLOSE_S = 0.12
const HOLD_S = 0.04
const OPEN_S = 0.16
/** Total length of one blink. */
export const BLINK_TOTAL_S = BLINK_CLOSE_S + HOLD_S + OPEN_S
/** Pause between the two blinks of a double blink. */
const DOUBLE_GAP_S = 0.1
/** Share of blinks that are double. */
export const DOUBLE_BLINK_CHANCE = 0.2

/** Seconds to wait before the next blink, from a 0..1 random number. */
export function nextBlinkDelay(rand: () => number): number {
  return BLINK_MIN_S + rand() * (BLINK_MAX_S - BLINK_MIN_S)
}

/** How closed the lids are `t` seconds into a blink: 0 open .. 1 closed. */
export function blinkProfile(t: number): number {
  if (t <= 0 || t >= BLINK_TOTAL_S) return 0
  const ease = (x: number) => x * x * (3 - 2 * x)
  if (t < BLINK_CLOSE_S) return ease(t / BLINK_CLOSE_S)
  if (t < BLINK_CLOSE_S + HOLD_S) return 1
  return 1 - ease((t - BLINK_CLOSE_S - HOLD_S) / OPEN_S)
}

export type Blinker = {
  rand: () => number
  /** Seconds until the next blink starts (while idle). */
  wait: number
  /** Seconds into the current blink, or -1 when idle. */
  t: number
  /** The blink in progress is the first of a double blink. */
  doubleNext: boolean
  /** The blink in progress is the second of a double blink. */
  second: boolean
}

export function createBlinker(rand: () => number = Math.random): Blinker {
  return { rand, wait: nextBlinkDelay(rand), t: -1, doubleNext: false, second: false }
}

/** Advance by `dt` seconds. Returns how closed the lids are, 0..1. */
export function stepBlinker(b: Blinker, dt: number): number {
  if (b.t < 0) {
    b.wait -= dt
    if (b.wait > 0) return 0
    b.t = 0
    if (!b.second) b.doubleNext = b.rand() < DOUBLE_BLINK_CHANCE
    return blinkProfile(0)
  }
  b.t += dt
  if (b.t >= BLINK_TOTAL_S) {
    b.t = -1
    if (b.doubleNext && !b.second) {
      b.second = true
      b.doubleNext = false
      b.wait = DOUBLE_GAP_S
    } else {
      b.second = false
      b.doubleNext = false
      b.wait = nextBlinkDelay(b.rand)
    }
    return 0
  }
  return blinkProfile(b.t)
}
