import { FINALE } from '../content/script'
import { useFinaleUnlocked } from '../lantern/useLantern'
import { stageAtLeast, useStage } from '../opening/openingStore'
import { WINDOW_STOP_PAGE } from '../scene/cameraPath'
import { STOP_EPSILON } from '../walk/steps'
import { useWalkTarget } from '../walk/walkInput'
import '../lantern/lantern.css'

/** "Step through the window": at the last stop, once every lantern is lit. */
export function FinaleButton({ onOpen }: { onOpen: () => void }) {
  const stage = useStage()
  const target = useWalkTarget()
  const unlocked = useFinaleUnlocked()
  if (!stageAtLeast(stage, 'hall') || !unlocked || Math.abs(target - WINDOW_STOP_PAGE) > STOP_EPSILON) return null
  return (
    <button type="button" className="hall-button" onClick={onOpen}>
      {FINALE.enter}
    </button>
  )
}
