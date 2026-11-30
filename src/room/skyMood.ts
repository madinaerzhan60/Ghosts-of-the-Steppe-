import { palette } from '../theme/palette.ts'

/** Sky colors for the mood of the story. Pure: no three.js, no clock. Channels are sRGB 0..1. */
export type Rgb = readonly [number, number, number]
export type SkyColors = { top: Rgb; mid: Rgb; horizon: Rgb }

/** How far along each path the sky goes at mood +1 / -1, so the night still reads as night. */
export const MOOD_MAX_BLEND = 0.85
/** The warm horizon passes violet at this point of its path (teal straight to gold would turn grey-green). */
export const WARM_KNOT = 0.45

export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

const C = {
  top: hexToRgb(palette.skyTop),
  mid: hexToRgb(palette.skyMid),
  horizon: hexToRgb(palette.skyHorizon),
  background: hexToRgb(palette.background),
  ridgeNear: hexToRgb(palette.ridgeNear),
  ridgeFar: hexToRgb(palette.ridgeFar),
  gold: hexToRgb(palette.ghost),
  haze: hexToRgb(palette.cityHaze),
}
const WARM_MID = mix(C.mid, C.gold, 0.35)

/** Where a path of colors is at `s` (0..1): piecewise linear through `[position, color]` knots. */
function along(path: readonly (readonly [number, Rgb])[], s: number): Rgb {
  for (let i = 1; i < path.length; i++) {
    const [p1, c1] = path[i]!
    if (s <= p1) {
      const [p0, c0] = path[i - 1]!
      return mix(c0, c1, p1 === p0 ? 1 : (s - p0) / (p1 - p0))
    }
  }
  return path[path.length - 1]![1]
}

const WARM = {
  top: [[0, C.top], [1, C.mid]],
  mid: [[0, C.mid], [1, WARM_MID]],
  horizon: [[0, C.horizon], [WARM_KNOT, C.mid], [1, C.haze]],
} as const
const COLD = {
  top: [[0, C.top], [1, C.background]],
  mid: [[0, C.mid], [1, C.ridgeNear]],
  horizon: [[0, C.horizon], [1, C.ridgeFar]],
} as const

/** The leopard's value (0..1) as a mood from -1 (coldest) to +1 (warmest). NaN gives 0. */
export function moodFromLeopard(leopard: number): number {
  if (!Number.isFinite(leopard)) return 0
  return Math.min(1, Math.max(-1, (leopard - 0.5) * 2))
}

/** The sky at a mood. Mood 0 is exactly the palette's sky. */
export function skyColors(mood: number): SkyColors {
  const m = Number.isFinite(mood) ? Math.min(1, Math.max(-1, mood)) : 0
  if (m === 0) return { top: C.top, mid: C.mid, horizon: C.horizon }
  const s = Math.abs(m) * MOOD_MAX_BLEND
  const paths = m > 0 ? WARM : COLD
  return { top: along(paths.top, s), mid: along(paths.mid, s), horizon: along(paths.horizon, s) }
}
