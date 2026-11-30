// Üki's wing flap. Angles are in degrees, positive = wing raised. Pure functions.

/** What the wings are doing. Maps to flight phases (see flight.ts) plus hover and the happy flap. */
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

const POSES: Record<FlapMode, WingPose> = {
  // Slow, soft beats while hanging in the air.
  hover: { hz: 1.5, amp: 24, mid: 6, outerAmp: 18, spread: 0.45 },
  // Fast, big beats when starting.
  launch: { hz: 4.4, amp: 50, mid: 8, outerAmp: 34, spread: 0.3 },
  cruise: { hz: 3.2, amp: 40, mid: 8, outerAmp: 28, spread: 0.35 },
  // Fully spread and still.
  glide: { hz: 0, amp: 0, mid: 14, outerAmp: 0, spread: 1 },
  // Wide, raised wings catching the air before stopping.
  brake: { hz: 2.4, amp: 20, mid: 30, outerAmp: 16, spread: 0.85 },
  happy: { hz: 4.6, amp: 55, mid: 10, outerAmp: 36, spread: 0.4 },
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
