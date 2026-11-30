import { animalColor } from '../content/animalColor'
import { loadWakeLine } from '../content/loadAnimals'
import { CASES } from '../scene/layout'
import { getStage, stageAtLeast } from '../opening/openingStore'
import { startAwake } from './awakeStore'

/**
 * The visitor touched a case (click, tap, or the "Awaken" button).
 * Works for all four cases: the animal, its color and its line come from animals.json.
 */
export function wakeCase(caseId: string): boolean {
  // The cases stand behind the museum walls while the visitor is still outside: a click on the
  // facade reaches them through the stone (3D pointer events ignore walls), so it must not wake them.
  if (!stageAtLeast(getStage(), 'hall')) return false
  const def = CASES.find((c) => c.id === caseId)
  if (!def) return false
  // Lines still marked TODO are never shown to visitors, only while developing.
  const text = loadWakeLine(def.animal, import.meta.env.DEV)
  return startAwake(caseId, text ? { text, color: animalColor(def.animal) } : null)
}
