import { useSyncExternalStore } from 'react'
import { finaleUnlocked, isLit, litCount, subscribeLanterns } from './lanternStore'

/** How many lanterns are lit. */
export function useLitCount(): number {
  return useSyncExternalStore(subscribeLanterns, litCount)
}

/** Is this case's lantern lit? */
export function useIsLit(caseId: string): boolean {
  return useSyncExternalStore(subscribeLanterns, () => isLit(caseId))
}

/** Has the finale window been unlocked (all lanterns lit)? */
export function useFinaleUnlocked(): boolean {
  return useSyncExternalStore(subscribeLanterns, finaleUnlocked)
}
