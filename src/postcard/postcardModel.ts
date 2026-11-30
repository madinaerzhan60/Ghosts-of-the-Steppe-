// What goes on the postcard, as plain data: the title and the cub's letter for each ending, which
// stamps are lit, the date line, the file name and the saved picture's size. No DOM, no React.

import script from '../content/script.en.json' with { type: 'json' }
import type { Animal } from '../content/types.ts'
import type { Epilogue } from '../room/decisions.ts'
import { CASES } from '../scene/layout.ts'
import { sanitizeName } from '../name/visitorName.ts'
import { TRAP_PHOTO } from '../room/story/storyScenes.ts'

const P = script.postcard

/** The saved picture: both sides, front on top, back below. */
export const PNG_SIZE = { width: 1080, height: 1920 } as const

/** One side of the card is this size in the saved picture (3:2), and in the layout code below. */
export const CARD_SIDE = { width: 1000, height: 667 } as const

export const ENDINGS: readonly Epilogue[] = ['bright', 'middle', 'faded']

/** "Guardian of the Mountains" / "Keeper of Hope" / "Keeper of Memories". */
export function endingTitle(ending: Epilogue): string {
  return P.titles[ending]
}

/** "Dear Aigerim," or, with no name, "Dear human,". */
export function salutation(name: string): string {
  const clean = sanitizeName(name)
  return clean ? P.dear.replace('{name}', clean) : P.dearNoName
}

export type Letter = {
  salutation: string
  paragraphs: string[]
  /** The line under the cub's letter, the same for every ending. */
  hope: string
}

/** The cub's letter for the leopard's ending. */
export function letterFor(ending: Epilogue, name: string): Letter {
  return { salutation: salutation(name), paragraphs: [...P.letters[ending]], hope: P.hope }
}

export type StampId = 'tiger' | 'leopard' | 'saiga' | 'seal'

export type StampDef = { id: StampId; animalId: string; src: string }

/** The four stamps in the order of the card (and of the cases). Only .webp. */
export const STAMPS: readonly StampDef[] = [
  { id: 'tiger', animalId: 'turan-tiger', src: '/postcard/stamp-tiger.webp' },
  { id: 'leopard', animalId: 'snow-leopard', src: '/postcard/stamp-leopard.webp' },
  { id: 'saiga', animalId: 'saiga', src: '/postcard/stamp-saiga.webp' },
  { id: 'seal', animalId: 'caspian-seal', src: '/postcard/stamp-seal.webp' },
]

export type StampState = StampDef & {
  /** Lit = in full color with a soft glow; not lit = grey. */
  lit: boolean
  /** The animal's own glow color (from animals.json). */
  color: string
}

/** A stamp is lit when the lantern of its animal's case is lit. */
export function stampStates(litCaseIds: Iterable<string>, animals: readonly Pick<Animal, 'id' | 'color'>[]): StampState[] {
  const lit = new Set(litCaseIds)
  return STAMPS.map((s) => {
    const caseId = CASES.find((c) => c.animal === s.animalId)?.id
    return {
      ...s,
      lit: caseId !== undefined && lit.has(caseId),
      color: animals.find((a) => a.id === s.animalId)?.color ?? '#ffffff',
    }
  })
}

/** "30 November 2026". */
export function postcardDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

/** "Night Museum of the Steppe · 30 November 2026". */
export function footerText(date: Date): string {
  return `${P.footer} · ${postcardDate(date)}`
}

/** The site address as shown on the card: the host of the page the visitor is on. */
export function siteUrl(location: { host: string } | undefined): string {
  return location?.host ?? ''
}

/** "ghosts-of-the-steppe-{name}.png"; without a name, "ghosts-of-the-steppe.png". */
export function postcardFileName(name: string): string {
  const safe = sanitizeName(name)
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
  return safe ? `ghosts-of-the-steppe-${safe}.png` : 'ghosts-of-the-steppe.png'
}

/** Everything the card shows, in one object (used by the screen and by the saved picture). */
export type PostcardData = {
  name: string
  ending: Epilogue
  title: string
  letter: Letter
  stamps: StampState[]
  footer: string
  url: string
  /** The small line at the bottom of the front. */
  frontNote: string
  /** The camera trap photo, when the visitor set the trap in the leopard's autumn (null = not taken). */
  trapPhoto: string | null
}

export function postcardData(input: {
  name: string
  ending: Epilogue
  litCaseIds: Iterable<string>
  animals: readonly Pick<Animal, 'id' | 'color'>[]
  date: Date
  location?: { host: string }
  /** Did the visitor set the camera trap? */
  trapPhoto?: boolean
}): PostcardData {
  const name = sanitizeName(input.name)
  return {
    name,
    ending: input.ending,
    title: endingTitle(input.ending),
    letter: letterFor(input.ending, name),
    stamps: stampStates(input.litCaseIds, input.animals),
    footer: footerText(input.date),
    url: siteUrl(input.location),
    frontNote: P.frontNote,
    trapPhoto: input.trapPhoto ? TRAP_PHOTO : null,
  }
}

/** How far the card leans toward the pointer or the tilt, degrees. */
export const MAX_LEAN_DEG = 8

/**
 * Lean of the card for a pointer (or tilt) position, `x` and `y` from -1 (left / top) to 1
 * (right / bottom). Never more than MAX_LEAN_DEG on either axis; bad numbers give no lean.
 */
export function leanAngles(x: number, y: number, max: number = MAX_LEAN_DEG): { rotateX: number; rotateY: number } {
  const c = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(-1, v)) : 0)
  return { rotateX: -c(y) * max, rotateY: c(x) * max }
}
