import { STOP_EPSILON } from '../walk/steps.ts' // with extension: the tests run it in Node

/** The id of the case whose stop the walk is resting at, or null when it rests anywhere else. */
export function caseAtTarget(target: number, stopPages: Readonly<Record<string, number>>): string | null {
  for (const [id, page] of Object.entries(stopPages)) {
    if (Math.abs(page - target) <= STOP_EPSILON) return id
  }
  return null
}
