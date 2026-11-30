/**
 * The timing of a chapter title (SPRING, SUMMER, AUTUMN, WINTER). Pure: the same time
 * always gives the same picture. No React, no clock.
 *
 *  normal           gather 1.2 s, hold 1.5 s, dissolve 1.0 s  (3.7 s)
 *  reduced motion   fade in 1.0 s, hold 1.5 s, fade out 1.0 s (3.5 s)
 *  skipped          the title dissolves (or fades) out over 0.6 s from the moment of the skip
 */
export const GATHER_S = 1.2
export const HOLD_S = 1.5
export const DISSOLVE_S = 1.0
export const FADE_S = 1.0
export const SKIP_S = 0.6

export type TitleFrame = {
  /** 0..1 how far the particles have gathered into the letters. */
  gather: number
  /** 0..1 how far the letters have dissolved. */
  dissolve: number
  /** 0..1 opacity of the fading title (reduced motion). */
  fade: number
}

const clamp01 = (x: number) => (x > 0 ? (x < 1 ? x : 1) : 0) // NaN gives 0
const smooth = (x: number) => {
  const c = clamp01(x)
  return c * c * (3 - 2 * c)
}
const time = (t: number) => (Number.isFinite(t) && t > 0 ? t : 0)

/** When dissolving starts, seconds. */
export const DISSOLVE_AT = GATHER_S + HOLD_S
/** When the fade-out starts (reduced motion), seconds. */
export const FADE_OUT_AT = FADE_S + HOLD_S

/** Total length of a title, seconds. */
export function titleTotalSeconds(reduced: boolean): number {
  return reduced ? FADE_S + HOLD_S + FADE_S : DISSOLVE_AT + DISSOLVE_S
}

/** The title `t` seconds after it started. Every value is within 0..1 for any `t`. */
export function titleFrame(t: number, reduced: boolean): TitleFrame {
  const s = time(t)
  if (reduced) {
    return { gather: 1, dissolve: 0, fade: smooth(s / FADE_S) * (1 - smooth((s - FADE_OUT_AT) / FADE_S)) }
  }
  return { gather: smooth(s / GATHER_S), dissolve: smooth((s - DISSOLVE_AT) / DISSOLVE_S), fade: 1 }
}

/**
 * The title when the visitor skipped it `skipAt` seconds after it started (null = not skipped).
 * Continuous at the skip moment: it carries on from what is on screen and finishes in 0.6 s.
 */
export function titleFrameSkippable(t: number, skipAt: number | null, reduced: boolean): TitleFrame {
  const s = time(t)
  if (skipAt === null || !Number.isFinite(skipAt) || s <= skipAt) return titleFrame(s, reduced)
  const from = titleFrame(skipAt, reduced)
  const k = smooth((s - skipAt) / SKIP_S)
  if (reduced) return { ...from, fade: from.fade * (1 - k) }
  return { gather: from.gather, dissolve: from.dissolve + (1 - from.dissolve) * k, fade: 1 }
}

/** When the title is over (seconds after it started), also when skipped. */
export function titleEndSeconds(skipAt: number | null, reduced: boolean): number {
  const total = titleTotalSeconds(reduced)
  if (skipAt === null || !Number.isFinite(skipAt)) return total
  return Math.min(total, time(skipAt) + SKIP_S)
}
