/**
 * The hint shown when the visitor first stands in the hall ("Scroll or press → to walk"). Pure rules
 * plus a tiny store: once the visitor has moved, the hint is gone for good (it never comes back).
 */

/** How far the walk target must move (pages) to count as "the first move". */
export const FIRST_MOVE_PAGES = 0.05

const state = { dismissed: false }
const listeners = new Set<() => void>()

export function isHallHintDismissed(): boolean {
  return state.dismissed
}

export function dismissHallHint(): void {
  if (state.dismissed) return
  state.dismissed = true
  listeners.forEach((l) => l())
}

export function subscribeHallHint(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The visitor has moved if the walk target is now away from where it was on arrival. Bad numbers never count. */
export function hasMoved(baseline: number | null, target: number): boolean {
  if (baseline === null || !Number.isFinite(baseline) || !Number.isFinite(target)) return false
  return Math.abs(target - baseline) > FIRST_MOVE_PAGES
}

/** Back to a fresh visit (tests only). */
export function resetHallHint(): void {
  state.dismissed = false
  listeners.forEach((l) => l())
}
