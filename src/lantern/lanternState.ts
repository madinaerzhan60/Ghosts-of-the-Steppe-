// Pure rules for the lanterns: how many are lit, the text for the counter, when the finale opens,
// and how a case fills with light. No DOM, no React, no clock.

/** A case fills with warm light in this many seconds. */
export const LIGHT_SECONDS = 0.8

/**
 * The light level of one case, 0..1. A lit case rises to 1 over LIGHT_SECONDS and stays there;
 * a case that is not lit stays at 0. Never goes down, never leaves 0..1, ignores bad time steps.
 */
export function stepLevel(level: number, lit: boolean, dt: number): number {
  const current = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  if (!lit) return 0
  if (!Number.isFinite(dt) || dt <= 0) return current
  return Math.min(1, current + dt / LIGHT_SECONDS)
}

/** How many of the known cases are lit (ids that are not cases are not counted). */
export function countLit(lit: Iterable<string>, caseIds: readonly string[]): number {
  const known = new Set(caseIds)
  const seen = new Set<string>()
  for (const id of lit) if (known.has(id)) seen.add(id)
  return seen.size
}

/** The counter text in the top bar: "1 of 4 remembered". */
export function progressText(lit: number, total: number): string {
  return `${lit} of ${total} remembered`
}

/** The finale window opens only when every case is lit (and there is at least one case). */
export function isFinaleUnlocked(lit: number, total: number): boolean {
  return total > 0 && lit >= total
}
