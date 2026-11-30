/** Üki's lantern glows this much brighter for every lit case (15% each). */
export const LANTERN_BOOST_PER_CASE = 0.15

/** The brightness factor of Üki's lantern with `lit` cases lit: 1, 1.15, 1.3, ... Never below 1. */
export function lanternBoost(lit: number): number {
  const n = Number.isFinite(lit) ? Math.max(0, Math.floor(lit)) : 0
  return Math.round((1 + LANTERN_BOOST_PER_CASE * n) * 100) / 100
}
