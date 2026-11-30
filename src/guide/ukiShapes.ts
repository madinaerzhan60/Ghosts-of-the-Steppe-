// Hand-drawn looking outlines for Üki, built once from point lists (no images).
// Each outline is a closed Catmull-Rom curve through slightly jittered points, so no edge is a
// perfect ellipse or a straight line.

import { seededRandom } from '../utils/random.ts'

export type Pt = [number, number]

/** Closed smooth path through the points (Catmull-Rom converted to cubic Béziers). */
export function smoothClosed(pts: readonly Pt[]): string {
  const n = pts.length
  const f = (v: number) => v.toFixed(1)
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += `C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(p2[0])},${f(p2[1])}`
  }
  return d + 'Z'
}

/** Move every point by up to ±`amount` (deterministic for a seed). */
export function jitter(pts: readonly Pt[], seed: number, amount: number): Pt[] {
  const rand = seededRandom(seed)
  return pts.map(([x, y]) => [x + (rand() - 0.5) * 2 * amount, y + (rand() - 0.5) * 2 * amount])
}

/** Points around an ellipse; every other point is pushed out by `fluff` for a fluffy edge. */
export function ellipsePoints(cx: number, cy: number, rx: number, ry: number, n: number, seed: number, amount: number, fluff = 0): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const out = 1 + (i % 2 === 0 ? fluff / Math.max(rx, ry) : 0)
    pts.push([cx + Math.cos(a) * rx * out, cy + Math.sin(a) * ry * out])
  }
  return jitter(pts, seed, amount)
}

/** Mirror points across the vertical line x = axis. */
export function mirrorPoints(pts: readonly Pt[], axis = 300): Pt[] {
  return pts.map(([x, y]) => [2 * axis - x, y])
}

/** One path of small "u" scallops in rows, kept inside an ellipse (the chest). */
export function scallopRows(cx: number, cy: number, rx: number, ry: number, rows: number, rowGap: number, w: number, seed: number): string {
  const rand = seededRandom(seed)
  const f = (v: number) => v.toFixed(1)
  let d = ''
  for (let r = 0; r < rows; r++) {
    const y = cy - ry * 0.55 + r * rowGap
    const dy = (y - cy) / ry
    const half = rx * Math.sqrt(Math.max(0, 1 - dy * dy)) * 0.78
    const count = Math.max(1, Math.floor((half * 2) / w))
    const x0 = cx - (count * w) / 2 + (r % 2 ? w / 2 : 0)
    for (let i = 0; i < count; i++) {
      const x = x0 + i * w + (rand() - 0.5) * 3
      if (Math.abs(x + w / 2 - cx) > half) continue
      const yy = y + (rand() - 0.5) * 3
      d += `M${f(x)},${f(yy)}Q${f(x + w / 2)},${f(yy + w * 0.62)} ${f(x + w)},${f(yy)}`
    }
  }
  return d
}

// ---- Üki's outlines (drawing space 600 x 560, centred on x = 300) ----
// Chibi proportions: a big round head (about 55% of his height without the lantern),
// a small egg-shaped body, short rounded ear tufts, paddle wings, three short tail feathers.

/** An egg: the lower half is a little wider than the upper half. */
export function eggPoints(cx: number, cy: number, rx: number, ry: number, n: number, seed: number, amount: number): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    pts.push([cx + Math.cos(a) * rx * (1 + 0.09 * Math.sin(a)), cy + Math.sin(a) * ry])
  }
  return jitter(pts, seed, amount)
}

/** A rounded paddle feather from (ox, oy) toward -x: a blunt, soft tip, not a point. */
export function paddlePath(ox: number, oy: number, len: number, width: number): string {
  const w = width / 2
  const f = (v: number) => v.toFixed(1)
  return (
    `M${f(ox)},${f(oy)}` +
    `C${f(ox - len * 0.3)},${f(oy - w * 1.05)} ${f(ox - len * 0.97)},${f(oy - w * 0.85)} ${f(ox - len)},${f(oy)}` +
    `C${f(ox - len * 0.97)},${f(oy + w * 0.85)} ${f(ox - len * 0.3)},${f(oy + w * 1.05)} ${f(ox)},${f(oy)}Z`
  )
}

/** The same rounded feather hanging down from (ox, oy). */
export function paddleDownPath(ox: number, oy: number, len: number, width: number): string {
  const w = width / 2
  const f = (v: number) => v.toFixed(1)
  return (
    `M${f(ox)},${f(oy)}` +
    `C${f(ox + w * 1.05)},${f(oy + len * 0.3)} ${f(ox + w * 0.85)},${f(oy + len * 0.97)} ${f(ox)},${f(oy + len)}` +
    `C${f(ox - w * 0.85)},${f(oy + len * 0.97)} ${f(ox - w * 1.05)},${f(oy + len * 0.3)} ${f(ox)},${f(oy)}Z`
  )
}

/** Where the drawing's content starts and ends (ear tips, bottom of the lantern). */
export const DRAW_TOP = 60
export const DRAW_BOTTOM = 544

// Pivots of the rig (drawing units).
export const NECK = { x: 300, y: 300 } as const
export const EAR_L_PIVOT = { x: 244, y: 104 } as const
export const EAR_R_PIVOT = { x: 356, y: 104 } as const
export const BODY_CX = 300
export const BODY_CY = 384
export const BODY_CENTER = { x: BODY_CX, y: BODY_CY } as const
/** Where the toes hold the lantern string. */
export const LANTERN_PIVOT = { x: 300, y: 476 } as const
/** The lantern is drawn at this scale around the toes (small: Üki is the star, not the lantern). */
export const LANTERN_SCALE = 0.7

/** The egg-shaped body. */
export const BODY = { cx: BODY_CX, cy: BODY_CY, rx: 78, ry: 92 } as const
export const BODY_PATH = smoothClosed(eggPoints(BODY_CX, BODY_CY, BODY.rx, BODY.ry, 22, 11, 1.2))
export const HEAD = { cx: 300, cy: 190, rx: 126, ry: 108 } as const
export const HEAD_PATH = smoothClosed(ellipsePoints(HEAD.cx, HEAD.cy, HEAD.rx, HEAD.ry, 24, 23, 0.8, 1.5))

/** Short, soft, rounded tufts, tilted outward. The tip is at the top outer corner. */
const TUFT_LEFT: Pt[] = [
  [238, 114],
  [224, 98],
  [213, 80],
  [215, 66],
  [228, 61],
  [244, 68],
  [259, 86],
  [268, 106],
]
export const EAR_LEFT_PATH = smoothClosed(jitter(TUFT_LEFT, 5, 0.8))
export const EAR_RIGHT_PATH = smoothClosed(jitter(mirrorPoints(TUFT_LEFT), 6, 0.8))
/** A lighter, softer patch inside each tuft. */
export const EAR_LEFT_STRIPE = 'M232,98C226,88 224,78 229,73C238,77 246,87 251,100Z'
export const EAR_RIGHT_STRIPE = 'M368,98C374,88 376,78 371,73C362,77 354,87 349,100Z'

/**
 * Wings: ONE continuous fan each (no hand segment). The root is hidden behind the body at the upper
 * back; the fan opens outward and downward like a soft cape, with six rounded feather tips along its
 * trailing edge (longest at the outer end), and lighter covert feathers near the root.
 * Wing coordinates: the root is (0, 0) and the wing points toward -x (the right wing is mirrored).
 * A point is given by an angle phi (degrees, positive = up from level) and a distance r from the root.
 */
export const WING_ROOT = { left: { x: 276, y: 340 }, right: { x: 324, y: 340 } } as const
/** About as long as the body is tall. */
export const WING_LENGTH = 172
/** Tip distances from the root, from the outer (top) tip to the inner one: longest at the outer end. */
export const WING_TIP_RADII = [172, 170, 158, 142, 124, 104] as const
/** The fan is centred a little below level. */
export const WING_FAN_CENTER = -8
/** Tip angles of the resting fan (what `featherAngle` gives at mid spread), degrees from the fan centre. */
export const REST_TIP_ANGLES: readonly number[] = Array.from({ length: 6 }, (_, i) => (i - 2.5) * 10.5)

const RAD = Math.PI / 180
const f1 = (v: number) => v.toFixed(1)

/**
 * How far in the notch between two feather tips sits, as a share of the shorter tip's length.
 * Shallow notches (0.9, they were 0.8) keep the outer edge soft: with the wings up the tips read as
 * one scalloped edge, not as fingers.
 */
const NOTCH = 0.9
const LAST_NOTCH = 0.82

/** A point of the wing. The farther from the root, the more `bend` (degrees) it follows: a soft curve. */
export function wingPoint(phi: number, r: number, bend = 0): Pt {
  const a = (phi + bend * Math.pow(Math.max(0, r) / WING_LENGTH, 1.6)) * RAD
  return [-r * Math.cos(a), -r * Math.sin(a)]
}
const pp = (p: Pt) => `${f1(p[0])},${f1(p[1])}`

/**
 * The whole wing as one closed path. `tipAngles` are the six feather angles (degrees, from the fan
 * centre; the first is the top, outer tip); `bend` is how far the outer part of the fan is bent,
 * degrees (the flap's lag): the fan curves smoothly, nothing turns separately.
 */
export function wingFanPath(bend: number, tipAngles: readonly number[] = REST_TIP_ANGLES): string {
  const n = WING_TIP_RADII.length
  const phis = WING_TIP_RADII.map((_, i) => WING_FAN_CENTER - (tipAngles[i] ?? REST_TIP_ANGLES[i]!))
  const spacing = Math.abs(phis[0]! - phis[n - 1]!) / (n - 1)
  const half = Math.max(3, spacing / 2)
  const P = (phi: number, r: number): Pt => wingPoint(phi, r, bend)
  const r0 = WING_TIP_RADII[0]
  // Out along the leading edge (a smooth convex curve) to the first notch.
  let d = `M0,0C${pp(P(phis[0]! + 52, 36))} ${pp(P(phis[0]! + 36, r0 * 0.6))} ${pp(P(phis[0]! + half, r0 * 0.88))}`
  for (let i = 0; i < n; i++) {
    const r = WING_TIP_RADII[i]!
    const end =
      i < n - 1
        ? P(phis[i]! - half, Math.min(r, WING_TIP_RADII[i + 1]!) * NOTCH)
        : P(phis[i]! - half, r * LAST_NOTCH)
    // One soft, rounded feather tip: out to the tip and back in to the next notch.
    d += `C${pp(P(phis[i]! + half * 1.15, r * 1.1))} ${pp(P(phis[i]! - half * 1.15, r * 1.1))} ${pp(end)}`
  }
  // Back to the root along the inner edge (hidden behind the body).
  d += `C${pp(P(phis[n - 1]! - half - 14, WING_TIP_RADII[n - 1]! * 0.45))} ${pp(P(phis[n - 1]! - 6, 24))} 0,0Z`
  return d
}

/** A row of small round covert feathers: a scalloped band from the root out to `radius`. */
export function covertPath(radius: number, topDeg: number, bottomDeg: number, count: number): string {
  const step = (topDeg - bottomDeg) / count
  const P = (phi: number, r: number) => wingPoint(phi, r, 0)
  let d = `M0,0L${pp(P(topDeg, radius * 0.8))}`
  for (let i = 0; i < count; i++) {
    const a0 = topDeg - i * step
    const a1 = a0 - step
    d += `C${pp(P(a0 - step * 0.05, radius * 1.1))} ${pp(P(a1 + step * 0.05, radius * 1.1))} ${pp(P(a1, radius * 0.8))}`
  }
  return d + 'Z'
}
/** Two rows of coverts near the root, the outer row lighter than the wing, the inner row lighter still. */
export const COVERTS_OUTER = covertPath(100, 34, -50, 5)
export const COVERTS_INNER = covertPath(66, 42, -58, 5)

export const TAIL_PIVOT = { x: 300, y: 450 } as const
/** Three short rounded tail feathers. */
export const TAIL_FEATHERS = [
  { angle: -24, len: 46, width: 28 },
  { angle: 0, len: 50, width: 30 },
  { angle: 24, len: 46, width: 28 },
].map((f) => ({ ...f, d: paddleDownPath(TAIL_PIVOT.x, TAIL_PIVOT.y, f.len, f.width) }))

/** The cream belly with a soft scalloped edge, and small "u" feather marks on it. */
export const BELLY_PATH = smoothClosed(ellipsePoints(300, 404, 52, 66, 20, 41, 0.6, 5))
export const CHEST_SCALLOPS = scallopRows(300, 408, 50, 62, 4, 19, 18, 77)
export const BELLY_FLUFF = ''

/** A few tiny soft marks on the forehead between the tufts. */
export const FOREHEAD_MARKS = 'M278,120q4,7 8,0M296,116q4,7 8,0M314,120q4,7 8,0'

/** Very big round eyes in a heart-shaped facial disc. */
export const EYE = { r: 42, lx: 244, rx: 356, y: 204 } as const
export const FACE_DISC_PATH =
  'M300,176C292,150 262,138 236,146C206,156 190,184 192,212C194,244 232,262 270,264C284,266 294,272 300,278C306,272 316,266 330,264C368,262 406,244 408,212C410,184 394,156 364,146C338,138 308,150 300,176Z'
/** Pink blush ovals on the cheeks. */
export const BLUSH = [
  { cx: 214, cy: 254, rx: 17, ry: 10 },
  { cx: 386, cy: 254, rx: 17, ry: 10 },
] as const
export const BEAK_PATH = 'M289,231C291,225 309,225 311,231C312,241 306,252 300,257C294,252 288,241 289,231Z'

/** A happy eye: an upward curve (^) the width of the eye. */
export function happyEyePath(cx: number, y: number, r: number): string {
  const w = r * 0.62
  return `M${cx - w},${y + r * 0.2}Q${cx},${y - r * 0.62} ${cx + w},${y + r * 0.2}`
}
