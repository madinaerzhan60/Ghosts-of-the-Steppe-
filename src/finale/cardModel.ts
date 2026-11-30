import type { Animal } from '../content/types.ts' // with extension: the tests run it in Node

/** The saved card is a portrait PNG. */
export const CARD_SIZE = { width: 1080, height: 1350 } as const

export type CardSpirit = { id: string; name: string; color: string }

export type CardModel = {
  /** "I remembered 4 spirits of the steppe" */
  title: string
  /** "Ghosts of the Steppe" */
  game: string
  /** The whole sentence: "I remembered 4 spirits of the steppe — Ghosts of the Steppe" */
  text: string
  /** The animals, in the order of the cases, each in its own color. */
  spirits: CardSpirit[]
}

/** What goes on the "I remembered ..." card. `title` has an `{n}` for the number of spirits. */
export function cardModel(animals: readonly Animal[], texts: { title: string; game: string }): CardModel {
  const spirits = [...animals]
    .sort((a, b) => a.caseIndex - b.caseIndex)
    .map((a) => ({ id: a.id, name: a.name.en, color: a.color }))
  const title = texts.title.replace('{n}', String(spirits.length))
  return { title, game: texts.game, text: `${title} — ${texts.game}`, spirits }
}

/** Where each spirit's lantern sits on the card: evenly spaced in one row. */
export function spiritSlots(count: number, width: number = CARD_SIZE.width): number[] {
  if (count <= 0) return []
  return Array.from({ length: count }, (_, i) => Math.round(((i + 0.5) / count) * width))
}
