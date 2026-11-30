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

/** A long soft feather (leaf) from (ox, oy) toward -x, `len` long and `width` wide. */
export function featherPath(ox: number, oy: number, len: number, width: number, seed: number): string {
  const rand = seededRandom(seed)
  const j = () => (rand() - 0.5) * 3
  const w = width / 2
  const f = (v: number) => v.toFixed(1)
  return (
    `M${f(ox)},${f(oy)}` +
    `C${f(ox - len * 0.25)},${f(oy - w * 1.1 + j())} ${f(ox - len * 0.75)},${f(oy - w * 0.9 + j())} ${f(ox - len)},${f(oy + j())}` +
    `C${f(ox - len * 0.78)},${f(oy + w * 1.0 + j())} ${f(ox - len * 0.28)},${f(oy + w * 1.1 + j())} ${f(ox)},${f(oy)}Z`
  )
}

/** The same feather pointing down from (ox, oy). */
export function featherDownPath(ox: number, oy: number, len: number, width: number, seed: number): string {
  const rand = seededRandom(seed)
  const j = () => (rand() - 0.5) * 3
  const w = width / 2
  const f = (v: number) => v.toFixed(1)
  return (
    `M${f(ox)},${f(oy)}` +
    `C${f(ox + w * 1.1 + j())},${f(oy + len * 0.25)} ${f(ox + w * 0.9 + j())},${f(oy + len * 0.75)} ${f(ox + j())},${f(oy + len)}` +
    `C${f(ox - w * 1.0 + j())},${f(oy + len * 0.78)} ${f(ox - w * 1.1 + j())},${f(oy + len * 0.28)} ${f(ox)},${f(oy)}Z`
  )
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

export const BODY_CX = 300
export const BODY_CY = 335

export const BODY_PATH = smoothClosed(ellipsePoints(BODY_CX, BODY_CY, 88, 98, 22, 11, 1.6, 4))
export const HEAD_PATH = smoothClosed(ellipsePoints(300, 224, 100, 78, 22, 23, 1.6, 4))

const EAR_LEFT: Pt[] = [
  [230, 178],
  [219, 142],
  [209, 100],
  [204, 58],
  [224, 80],
  [243, 108],
  [262, 148],
  [270, 178],
]
export const EAR_LEFT_PATH = smoothClosed(jitter(EAR_LEFT, 5, 1.2))
export const EAR_RIGHT_PATH = smoothClosed(jitter(mirrorPoints(EAR_LEFT), 6, 1.2))
/** Dark inner stripe of an ear. */
export const EAR_LEFT_STRIPE = 'M226,150C222,124 215,98 211,74C226,94 238,118 248,152Z'
export const EAR_RIGHT_STRIPE = 'M374,150C378,124 385,98 389,74C374,94 362,118 352,152Z'

/** Inner wing in its own coordinates: shoulder at (0,0), wrist at (-148,0), pointing toward -x. */
const WING: Pt[] = [
  [12, -36],
  [-50, -52],
  [-112, -46],
  [-152, -22],
  [-160, 4],
  [-142, 32],
  [-96, 46],
  [-40, 50],
  [12, 40],
]
export const WING_PATH = smoothClosed(jitter(WING, 9, 1.5))
export const WRIST = { x: -148, y: 2 } as const
export const WING_SCALLOPS = scallopRows(-70, 0, 78, 44, 3, 17, 24, 31)

export const PRIMARIES = [
  { len: 128, width: 34 },
  { len: 142, width: 36 },
  { len: 150, width: 36 },
  { len: 146, width: 36 },
  { len: 134, width: 34 },
  { len: 118, width: 30 },
].map((f, i) => ({ ...f, d: featherPath(WRIST.x, WRIST.y, f.len, f.width, 40 + i) }))

export const TAIL_PIVOT = { x: 300, y: 408 } as const
export const TAIL_FEATHERS = [
  { angle: -34, len: 100, width: 30 },
  { angle: -17, len: 108, width: 32 },
  { angle: 0, len: 112, width: 32 },
  { angle: 17, len: 108, width: 32 },
  { angle: 34, len: 100, width: 30 },
].map((f, i) => ({ ...f, d: featherDownPath(TAIL_PIVOT.x, TAIL_PIVOT.y, f.len, f.width, 60 + i) }))

export const CHEST_SCALLOPS = scallopRows(BODY_CX, BODY_CY + 14, 88, 98, 6, 22, 24, 77)
export const BELLY_FLUFF = scallopRows(BODY_CX, BODY_CY + 60, 60, 40, 2, 15, 16, 78)

/** Feather marks on the forehead, between the ear tufts. */
export const FOREHEAD_MARKS = 'M268,166q4,10 9,2M290,160q4,11 9,2M312,160q4,11 9,2M334,166q4,10 9,2M279,176q4,8 8,1M323,176q4,8 8,1'

export const EYE = { r: 40, lx: 252, rx: 348, y: 226 } as const

export const BEAK_PATH = 'M286,246C288,237 312,237 314,246C315,256 307,267 300,278C293,267 285,256 286,246Z'
