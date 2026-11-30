import type { Animal } from '../content/types.ts' // with extension: the tests run it in Node

/** One thing the visitor can do for an animal: a link to its fund, from animals.json. */
export type FinaleAction = {
  animalId: string
  animalName: string
  /** The fund's name, as written in animals.json. */
  label: string
  url: string
  color: string
}

const isHttps = (url: unknown): url is string => typeof url === 'string' && url.trim().startsWith('https://')

/**
 * One action per animal that has a fund, in the order of the cases. Nothing is invented:
 * an animal without a fund (or with a fund that has no https link) gets no action.
 */
export function fundActions(animals: readonly Animal[]): FinaleAction[] {
  return [...animals]
    .sort((a, b) => a.caseIndex - b.caseIndex)
    .flatMap((a) =>
      a.fund && isHttps(a.fund.url)
        ? [{ animalId: a.id, animalName: a.name.en, label: a.fund.name.en, url: a.fund.url, color: a.color }]
        : [],
    )
}
