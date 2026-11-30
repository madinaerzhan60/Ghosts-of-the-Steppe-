type Spot = { id: string; x: number; z: number }

/**
 * The case in front of the visitor: only cases ahead along the walking direction (the hall runs
 * toward -z), the closest of them. A case the camera has just passed is never picked, even though
 * it may be nearer than the one on screen. Returns null when nothing is ahead.
 */
export function facingCase(x: number, z: number, cases: readonly Spot[]): { id: string; distance: number } | null {
  let best: { id: string; distance: number } | null = null
  for (const c of cases) {
    if (c.z >= z) continue // behind the camera (or level with it)
    const distance = Math.hypot(c.x - x, c.z - z)
    if (!best || distance < best.distance) best = { id: c.id, distance }
  }
  return best
}
