import { seededRandom } from '../utils/random.ts' // with extension: the tests run it in Node
import { CASES, CORRIDOR, HALF_WIDTH, type CaseDef } from './layout.ts'

/**
 * Where the grass and wildflowers grow once the museum comes alive, and how fast. Pure: positions are
 * seeded (the same every visit), so the tests can check that nothing grows inside a pedestal or a wall.
 */

export type Sprout = {
  x: number
  z: number
  /** Height multiplier (0.6..1.25). */
  scale: number
  yaw: number
  kind: 'grass' | 'flower'
  /** Which colour of the set (an index, taken modulo the set size by the component). */
  tint: number
  /** Seconds after the start before this one begins to grow. */
  delay: number
}

/** Cards around one lit pedestal (about 200; fewer in light mode). */
export const CASE_SPROUTS = 200
/** Cards over the whole corridor once all four cases are lit. */
export const HALL_SPROUTS = 700
/** One card grows from nothing to full in this many seconds. */
export const GROW_SECONDS = 1.6
/** Keep this far from the walls (the wood panelling). */
const WALL_MARGIN = 0.08
/** Keep this far around a pedestal's foot. */
const PEDESTAL_MARGIN = 0.05
/** The ring of growth around a pedestal reaches this far beyond its foot, metres. */
const RING = 1.1

const FLOWER_SHARE = 0.32

function sprout(rand: () => number, x: number, z: number, delay: number): Sprout {
  return {
    x,
    z,
    scale: 0.6 + rand() * 0.65,
    yaw: rand() * Math.PI,
    kind: rand() < FLOWER_SHARE ? 'flower' : 'grass',
    tint: Math.floor(rand() * 12),
    delay,
  }
}

/** Is a world point inside some pedestal's foot (with a margin)? */
export function insidePedestal(x: number, z: number, pedestalHalf: number, cases: readonly CaseDef[] = CASES): boolean {
  const r = pedestalHalf + PEDESTAL_MARGIN
  return cases.some((c) => Math.abs(x - c.x) < r && Math.abs(z - c.z) < r)
}

const insideWalls = (x: number) => Math.abs(x) <= HALF_WIDTH - WALL_MARGIN

/**
 * About CASE_SPROUTS cards on the floor around one case, in the case's own coordinates (origin at the
 * case). They grow outward from the pedestal: the nearer ones first.
 */
export function caseSprouts(def: CaseDef, pedestalHalf: number, count: number = CASE_SPROUTS): Sprout[] {
  const rand = seededRandom(Math.round(def.z * 131 + def.x * 17 + 999))
  const out: Sprout[] = []
  const outer = pedestalHalf + RING
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const lx = (rand() * 2 - 1) * outer
    const lz = (rand() * 2 - 1) * outer
    const wx = def.x + lx
    const wz = def.z + lz
    if (!insideWalls(wx) || insidePedestal(wx, wz, pedestalHalf, [def])) continue
    const reach = Math.max(Math.abs(lx), Math.abs(lz)) - pedestalHalf
    out.push(sprout(rand, lx, lz, Math.max(0, reach) * 1.1 + rand() * 0.4))
  }
  return out
}

/**
 * The whole corridor floor in bloom, in world coordinates: a wave that starts at the entrance and
 * rolls toward the finale window. Nothing inside a pedestal or a wall.
 */
export function hallSprouts(pedestalHalf: number, count: number = HALL_SPROUTS): Sprout[] {
  const rand = seededRandom(4242)
  const out: Sprout[] = []
  const z0 = -0.8
  const z1 = -CORRIDOR.length + 0.8
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const x = (rand() * 2 - 1) * (HALF_WIDTH - WALL_MARGIN)
    const z = z0 + rand() * (z1 - z0)
    if (insidePedestal(x, z, pedestalHalf)) continue
    out.push(sprout(rand, x, z, ((z0 - z) / (z0 - z1)) * 3 + rand() * 0.5))
  }
  return out
}

/** 0..1: how grown a card is `elapsed` seconds after its field started, given its own delay. Smooth, never back. */
export function growth(elapsed: number, delay: number, seconds: number = GROW_SECONDS): number {
  if (!Number.isFinite(elapsed) || !Number.isFinite(delay) || !(seconds > 0)) return 0
  const k = Math.min(1, Math.max(0, (elapsed - delay) / seconds))
  return k * k * (3 - 2 * k)
}

/** The moment every card of a field is fully grown (the frame loop can stop updating it then). */
export function fieldDone(sprouts: readonly Sprout[], seconds: number = GROW_SECONDS): number {
  return sprouts.reduce((m, s) => Math.max(m, s.delay), 0) + seconds
}
