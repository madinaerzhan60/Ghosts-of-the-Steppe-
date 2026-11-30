import { CASES } from '../scene/layout.ts' // with extension: the tests run it in Node
import { countLit, isFinaleUnlocked, stepLevel } from './lanternState.ts'

/**
 * Which lanterns are lit, for the whole visit. Plain module state (no React, no DOM), so it
 * survives a story being opened and closed. A lit lantern is never put out.
 */
export const CASE_IDS: readonly string[] = CASES.map((c) => c.id)

const lit = new Set<string>()
/** Light level of every case, 0..1, moved by `tickLanterns` once per frame. */
const levels: Record<string, number> = {}
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export function subscribeLanterns(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function isLit(caseId: string): boolean {
  return lit.has(caseId)
}

export function litCount(): number {
  return countLit(lit, CASE_IDS)
}

export function finaleUnlocked(): boolean {
  return isFinaleUnlocked(litCount(), CASE_IDS.length)
}

/** Light the lantern of a case. Unknown cases and cases that are already lit change nothing. */
export function lightCase(caseId: string): boolean {
  if (!CASE_IDS.includes(caseId) || lit.has(caseId)) return false
  lit.add(caseId)
  notify()
  return true
}

/** 0..1: how full of warm light a case is right now (used by the 3D scene every frame). */
export function lanternLevel(caseId: string): number {
  return levels[caseId] ?? 0
}

/** Advances the light in every case by `dt` seconds. Called once per frame. */
export function tickLanterns(dt: number): void {
  for (const id of CASE_IDS) levels[id] = stepLevel(levels[id] ?? 0, lit.has(id), dt)
}

/** Back to a fresh visit (tests only). */
export function resetLanterns(): void {
  lit.clear()
  for (const id of CASE_IDS) levels[id] = 0
  notify()
}
