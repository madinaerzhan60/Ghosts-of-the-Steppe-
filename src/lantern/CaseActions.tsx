import { useEffect, useState } from 'react'
import { getStory } from '../content/loadStories'
import { HALL_UI } from '../content/script'
import { stageAtLeast, useStage } from '../opening/openingStore'
import { CASES } from '../scene/layout'
import { CASE_STOP_PAGES } from '../scene/cameraPath'
import { nearestCase } from '../scene/nearestCase'
import { useWalkTarget } from '../walk/walkInput'
import { caseAtTarget } from './caseTarget'
import { lightLantern } from './light'
import { useIsLit } from './useLantern'
import './lantern.css'

/** The camera counts as arrived at a case within this distance, metres. */
const ARRIVED = 5.0

type Props = {
  /** The lantern is lit and the visitor wants the animal's story. */
  onHear: (animalId: string) => void
}

/**
 * The one button of a case: "Light the lantern" while it is dark, then "Hear his story" /
 * "Hear her story". It shows only when the walk rests at that case and the camera has arrived.
 */
export function CaseActions({ onHear }: Props) {
  const stage = useStage()
  const target = useWalkTarget()
  const [arrived, setArrived] = useState<string | null>(null)

  // The camera glides in: check a few times a second whether it has reached the case.
  useEffect(() => {
    const id = window.setInterval(() => {
      setArrived(nearestCase.distance < ARRIVED ? nearestCase.id : null)
    }, 150)
    return () => window.clearInterval(id)
  }, [])

  const caseId = caseAtTarget(target, CASE_STOP_PAGES)
  if (!stageAtLeast(stage, 'hall') || !caseId || arrived !== caseId) return null
  return <CaseButton caseId={caseId} onHear={onHear} />
}

function CaseButton({ caseId, onHear }: { caseId: string; onHear: (animalId: string) => void }) {
  const lit = useIsLit(caseId)
  const animalId = CASES.find((c) => c.id === caseId)?.animal
  if (!animalId) return null
  // The snow leopard has no short story in stories.en.json: her story is the decision room.
  const pronoun = getStory(animalId)?.pronoun ?? 'her'

  return (
    <button
      type="button"
      className="hall-button"
      data-lit={lit}
      onClick={() => (lit ? onHear(animalId) : lightLantern(caseId))}
    >
      {lit ? `Hear ${pronoun} story` : HALL_UI.light}
    </button>
  )
}
