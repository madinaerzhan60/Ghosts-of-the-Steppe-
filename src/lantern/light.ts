import { getStage, stageAtLeast } from '../opening/openingStore'
import { lightCase } from './lanternStore'

/**
 * The visitor pressed "Light the lantern". Works for all four cases.
 */
export function lightLantern(caseId: string): boolean {
  // The cases stand behind the museum walls while the visitor is still outside, so nothing can be lit yet.
  if (!stageAtLeast(getStage(), 'hall')) return false
  return lightCase(caseId)
}
