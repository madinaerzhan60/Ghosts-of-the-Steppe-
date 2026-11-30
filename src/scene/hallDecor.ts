import { CASES, CORRIDOR, HALF_WIDTH, type CaseDef } from './layout.ts' // with extension: the tests run it in Node

/**
 * Where the hall's decoration hangs: the framed story paintings next to each case, the tall moonlit
 * windows on one wall and the pendant lamps along the ceiling. Pure data, so the tests can check that
 * nothing overlaps and everything is inside the hall.
 */

/** The two story pictures hung next to each animal's case. */
export const PAINTINGS_BY_ANIMAL: Readonly<Record<string, readonly [string, string]>> = {
  'turan-tiger': ['/story/turan-tiger/11-tiger-home.webp', '/story/turan-tiger/13-tiger-return.webp'],
  'snow-leopard': ['/story/leopard/01-prologue.webp', '/story/leopard/03-summer-b.webp'],
  saiga: ['/story/saiga/21-saiga-home.webp', '/story/saiga/23-saiga-back.webp'],
  'caspian-seal': ['/story/caspian-seal/31-seal-home.webp', '/story/caspian-seal/33-seal-hope.webp'],
}

/** Size of the picture inside the frame (the story pictures are 3:2), and the frame around it. */
export const PAINTING = { width: 0.9, height: 0.6, frame: 0.07, depth: 0.05, centerY: 1.95 } as const
/** A painting hangs this far along the wall from its case, on each side. */
export const PAINTING_OFFSET = 1.4

export type Painting = { animal: string; url: string; side: -1 | 1; x: number; y: number; z: number }

/** Two paintings per case, one on each side of it, on the case's own wall. */
export function paintings(cases: readonly CaseDef[] = CASES): Painting[] {
  return cases.flatMap((c) =>
    (PAINTINGS_BY_ANIMAL[c.animal] ?? []).map((url, i) => ({
      animal: c.animal,
      url,
      side: c.side,
      x: c.side * (HALF_WIDTH - 0.03),
      y: PAINTING.centerY,
      // The earlier picture of the story hangs nearer the entrance.
      z: c.z + (i === 0 ? PAINTING_OFFSET : -PAINTING_OFFSET),
    })),
  )
}

/** Tall, narrow windows with cold moonlight, all on the left wall. */
export const WINDOW = { width: 0.7, height: 2.3, bottom: 1.25, side: -1 as const } as const
export const WINDOW_Z: readonly number[] = [-3.2, -13, -23.5]

export type Span = { side: -1 | 1; from: number; to: number }

/** The stretch of wall (along z) each painting and window covers, frame included. */
export function wallSpans(cases: readonly CaseDef[] = CASES): Span[] {
  const half = PAINTING.width / 2 + PAINTING.frame
  return [
    ...paintings(cases).map((p) => ({ side: p.side, from: p.z - half, to: p.z + half })),
    ...WINDOW_Z.map((z) => ({ side: WINDOW.side, from: z - WINDOW.width / 2 - 0.08, to: z + WINDOW.width / 2 + 0.08 })),
  ]
}

/** Pendant lamps hang down the middle of the ceiling, between the cases. */
export const PENDANT = { dropTo: 3.15, count: 4 } as const
export function pendantZ(cases: readonly CaseDef[] = CASES): number[] {
  const zs = [...cases].map((c) => c.z).sort((a, b) => b - a)
  // One before the first case, then one between each pair of cases: count = cases.length.
  const out = [zs[0]! + 2.5]
  for (let i = 0; i + 1 < zs.length; i++) out.push((zs[i]! + zs[i + 1]!) / 2)
  return out.slice(0, PENDANT.count).filter((z) => z < 0 && z > -CORRIDOR.length)
}
