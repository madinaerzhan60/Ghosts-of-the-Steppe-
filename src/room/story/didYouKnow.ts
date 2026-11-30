import { loadAnimals } from '../../content/loadAnimals.ts' // with extension: the tests run it in Node
import type { Fact } from '../../content/types.ts'

/**
 * Which fact of animals.json the "Did you know?" card shows after each story scene (found by its year). A scene that is not listed, or whose fact is missing or has no source, gets no card.
 */
const FACT_FOR_SCENE: Record<string, { animalId: string; year: number }> = {
  '11-tiger-home': { animalId: 'turan-tiger', year: 2018 }, // the reserve that protects the reeds
  '12-tiger-gone': { animalId: 'turan-tiger', year: 1948 },
  '13-tiger-return': { animalId: 'turan-tiger', year: 2026 },
  '22-saiga-almost-gone': { animalId: 'saiga', year: 2024 },
  '32-seal-danger': { animalId: 'caspian-seal', year: 2024 },
}

/** The fact for a scene, or null. Facts without a source are never returned (loadAnimals drops them). */
export function factForScene(sceneId: string): Fact | null {
  const entry = FACT_FOR_SCENE[sceneId]
  if (!entry) return null
  const animal = loadAnimals().find((a) => a.id === entry.animalId)
  return animal?.facts.find((f) => f.year === entry.year) ?? null
}

export const SCENES_WITH_FACT: readonly string[] = Object.keys(FACT_FOR_SCENE)
