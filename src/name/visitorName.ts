// The visitor's name: what Üki calls them in the hall and what the postcard says.
// Optional. Plain functions, no React; the storage is passed in so the tests can fake it.

export const NAME_MAX = 20
export const NAME_STORAGE_KEY = 'ghosts-of-the-steppe:name'

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * Cleans what the visitor typed: control and invisible characters go, runs of white space become
 * one space, the ends are trimmed, and at most NAME_MAX characters are kept (whole characters,
 * so an emoji or an accent is never cut in half). Returns '' when nothing is left.
 */
export function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const cleaned = raw
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  return Array.from(cleaned).slice(0, NAME_MAX).join('').trim()
}

function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null // blocked (private mode, cookies off)
  }
}

/** The name saved on this device, or ''. Never throws. */
export function loadSavedName(storage: Storage | null = defaultStorage()): string {
  try {
    return sanitizeName(storage?.getItem(NAME_STORAGE_KEY))
  } catch {
    return ''
  }
}

/** Saves the name ('' forgets it). Never throws; returns false when the storage was unusable. */
export function saveName(name: string, storage: Storage | null = defaultStorage()): boolean {
  try {
    if (!storage) return false
    const clean = sanitizeName(name)
    if (clean) storage.setItem(NAME_STORAGE_KEY, clean)
    else storage.removeItem(NAME_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

// ---- the name for this visit ----

let current = ''

/** The name for this visit ('' = none). */
export function getVisitorName(): string {
  return current
}

/** Sets (and saves) the name. Skipping sets ''. */
export function setVisitorName(raw: unknown, storage?: Storage | null): string {
  current = sanitizeName(raw)
  if (storage === undefined) saveName(current)
  else saveName(current, storage)
  return current
}

/** "Come, {name}." with a name, "Come." without. */
export function fillName(template: string, name: string): string {
  return template.replace('{name}', name)
}
