/**
 * Where Üki can be:
 * -4 = in front of the doors, close to the visitor (the welcome),
 * -3 = unused (kept so the numbers stay stable),
 * -2 = at the doors,
 * -1 = just inside the hall, 0..CASES.length-1 = beside that case,
 * CASES.length = by the far doorway.
 */
export type GuideSpot = number

export const SPOT = { welcome: -4, perch: -3, door: -2, inside: -1 } as const

/**
 * The hall spot for a camera at `cameraZ`: just inside, then the first case still ahead of the
 * camera, then the far doorway (= `caseZs.length`).
 */
export function spotForCamera(cameraZ: number, caseZs: readonly number[]): GuideSpot {
  if (cameraZ > -1.6) return SPOT.inside
  const i = caseZs.findIndex((z) => z < cameraZ - 1.0)
  return i === -1 ? caseZs.length : i
}
