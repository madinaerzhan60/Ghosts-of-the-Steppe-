/**
 * A rough, hand-drawn style outline of Kazakhstan and the place where each animal lives.
 * Pure: longitude/latitude in, SVG coordinates out. The outline is deliberately simple (about 50
 * points, smoothed into curves): it is a picture of the country, not a survey.
 */

/** [longitude, latitude], clockwise from the north-west. */
export const OUTLINE: ReadonlyArray<readonly [number, number]> = [
  [47.0, 50.5], [50.5, 51.6], [54.0, 51.1], [55.8, 50.6], [60.0, 50.7], [61.5, 51.3], [61.2, 53.0],
  [65.0, 54.6], [69.0, 55.4], [73.5, 54.1], [77.5, 53.5], [80.0, 51.0], [82.0, 50.7], [84.5, 50.0],
  [87.3, 49.1], [85.5, 47.0], [83.0, 47.2], [82.2, 45.5], [80.4, 45.0], [80.2, 42.2], [78.0, 42.85],
  [74.0, 43.1], [72.0, 42.8], [70.9, 42.3], [69.2, 41.4], [66.0, 42.9], [61.2, 44.3], [58.5, 45.5],
  [56.0, 44.5], [55.5, 41.5], [53.0, 42.0], [51.2, 43.3], [50.4, 44.6], [52.0, 45.4], [53.2, 46.4],
  [51.0, 47.0], [49.0, 46.4], [47.5, 45.8], [46.8, 47.5], [47.5, 49.0],
]

export type Place = { lon: number; lat: number; label: string }

/** Where each animal lives. The first scene of each story shows this on the map. */
export const PLACES: Record<string, Place> = {
  'snow-leopard': { lon: 77.0, lat: 43.4, label: 'Mountains near Almaty' },
  'turan-tiger': { lon: 74.5, lat: 45.4, label: 'Ile-Balkhash' },
  saiga: { lon: 68.5, lat: 47.5, label: 'Central steppe' },
  'caspian-seal': { lon: 51.9, lat: 45.0, label: 'Caspian coast' },
}

/** The scene that opens each animal's story (the map is drawn on this one). */
export const FIRST_SCENE: Record<string, string> = {
  '01-prologue': 'snow-leopard',
  '11-tiger-home': 'turan-tiger',
  '21-saiga-home': 'saiga',
  '31-seal-home': 'caspian-seal',
}

export const VIEW = { width: 200, height: 112 } as const

const LON0 = 45.5
const LAT_TOP = 56
const SCALE = 7 // SVG units per degree of latitude
const COS_LAT = 0.669 // cos(48 deg): a degree of longitude is this much shorter

/** Longitude/latitude to SVG x/y (equirectangular, stretched for the latitude). */
export function project(lon: number, lat: number): { x: number; y: number } {
  return { x: 4 + (lon - LON0) * COS_LAT * SCALE, y: 2 + (LAT_TOP - lat) * SCALE }
}

/** A closed, smooth path through the points (Catmull-Rom turned into cubic curves). */
export function smoothClosedPath(points: ReadonlyArray<{ x: number; y: number }>): string {
  const n = points.length
  if (n < 3) return ''
  const f = (v: number) => v.toFixed(1)
  const at = (i: number) => points[((i % n) + n) % n]!
  let d = `M${f(at(0).x)} ${f(at(0).y)}`
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    d += `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p2.x)} ${f(p2.y)}`
  }
  return `${d}Z`
}

export const OUTLINE_PATH = smoothClosedPath(OUTLINE.map(([lon, lat]) => project(lon, lat)))

/** True when the point is inside the outline (straight edges). */
export function insideOutline(lon: number, lat: number): boolean {
  let inside = false
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i]!
    const [xj, yj] = OUTLINE[j]!
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
