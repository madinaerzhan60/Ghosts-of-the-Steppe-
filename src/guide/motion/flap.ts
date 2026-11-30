// Üki's wing flap. Angles are in degrees, positive = wing raised. Pure functions.

/** What the wings are doing. Maps to flight phases (see flight.ts) plus hover and the happy flap.
 * One wing is a single fan: `mid`/`amp` swing all of it from the hidden root, `outerAmp` is a gentle
 * bend of its outer half that lags a little (there is no separate hand). */
export type FlapMode = 'hover' | 'launch' | 'cruise' | 'glide' | 'brake' | 'happy'

export type WingPose = {
  /** Flaps per second (0 = wings still). */
  hz: number
  /** Inner wing swing around `mid`, degrees. */
  amp: number
  /** Inner wing centre angle, degrees. */
  mid: number
  /** Extra swing of the outer feathers relative to the inner wing, degrees. */
  outerAmp: number
  /** 0 = feathers folded together, 1 = fanned wide. */
  spread: number
}

/** Outer feathers trail the inner wing by this share of a flap cycle. */
export const OUTER_LAG = 0.16
/** Each primary feather trails the one before it by this share of a cycle. */
export const FEATHER_LAG = 0.025

/** The wing never swings more than this far from level, degrees (centre + swing + bend together). */
export const MAX_FLAP_DEG = 35

const POSES: Record<FlapMode, WingPose> = {
  // Half-open and a little lowered, like a soft cape; slow, gentle beats.
  hover: { hz: 1.1, amp: 8, mid: -14, outerAmp: 6, spread: 0.5 },
  // Wide open in flight, with bigger beats (still within +-35 degrees).
  launch: { hz: 4.4, amp: 22, mid: 2, outerAmp: 10, spread: 1 },
  cruise: { hz: 3.2, amp: 20, mid: 2, outerAmp: 9, spread: 1 },
  // Fully spread and still.
  glide: { hz: 0, amp: 0, mid: 12, outerAmp: 0, spread: 1 },
  // Wide, raised wings catching the air before stopping.
  brake: { hz: 2.4, amp: 8, mid: 18, outerAmp: 6, spread: 1 },
  happy: { hz: 4.6, amp: 22, mid: 4, outerAmp: 9, spread: 0.8 },
}

/** Target wing pose for a mode. With reduced motion the flap is slow and small. */
export function wingPose(mode: FlapMode, reduced = false): WingPose {
  const p = POSES[mode]
  if (!reduced) return { ...p }
  if (mode === 'glide') return { ...p }
  return { hz: 0.5, amp: p.amp * 0.3, mid: p.mid, outerAmp: p.outerAmp * 0.3, spread: p.spread }
}

/**
 * One flap cycle, `phase` in cycles (any real number). Returns -1..1.
 * The upstroke is slower than the downstroke: the sine's time axis is skewed.
 */
export function flapWave(phase: number): number {
  const u = phase * Math.PI * 2
  return Math.sin(u - 0.35 * Math.sin(u))
}

export type WingAngles = { inner: number; outer: number }

/** Inner wing from the shoulder, and the outer segment (relative to the inner wing), which lags. */
export function flapAngles(phase: number, pose: WingPose): WingAngles {
  return {
    inner: pose.mid + pose.amp * flapWave(phase),
    outer: pose.outerAmp * flapWave(phase - OUTER_LAG),
  }
}

/** Fan angle of primary feather `i` of `count`, plus a little extra flex that trails behind. */
export function featherAngle(i: number, count: number, phase: number, pose: WingPose): number {
  const step = 6 + 9 * pose.spread
  const base = (i - (count - 1) / 2) * step
  const flex = 0.18 * pose.outerAmp * flapWave(phase - OUTER_LAG - FEATHER_LAG * (i + 1))
  return base + flex
}
