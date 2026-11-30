import { LANG } from '../content/lang'
import { HALL_UI } from '../content/script'
import opening from '../content/opening.json' with { type: 'json' }
import { useEntered, useStage, type Stage } from '../opening/openingStore'
import { useCanStep, walkNext, walkPrevious } from '../walk/walkInput'
import './nextButton.css'

/** Moments with nothing to step to (Üki appearing, flying, the doors opening). */
const WAITING: readonly Stage[] = ['name', 'arrive', 'fly', 'open']

/**
 * "Back" and "Next": walk to the previous or next resting point (one stop at a time), or
 * show Üki's next line. Back only exists inside the hall; Next goes away at the last stop.
 */
export function NextButton() {
  const stage = useStage()
  const entered = useEntered()
  const canNext = useCanStep(1)
  const canBack = useCanStep(-1)
  const inHall = stage === 'hall'
  // At the open doors only "Enter" goes on.
  const hidden = WAITING.includes(stage) || (stage === 'enter' && !entered) || (inHall && !canNext)
  const backHidden = !inHall || !canBack

  return (
    <div className="walk-buttons">
      <button
        type="button"
        className={backHidden ? 'next-button is-hidden' : 'next-button'}
        aria-hidden={backHidden}
        tabIndex={backHidden ? -1 : 0}
        onClick={(e) => {
          e.stopPropagation()
          walkPrevious()
        }}
      >
        <span aria-hidden="true">‹ </span>
        {HALL_UI.back}
      </button>
      <button
        type="button"
        className={hidden ? 'next-button is-hidden' : 'next-button'}
        aria-hidden={hidden}
        tabIndex={hidden ? -1 : 0}
        onClick={(e) => {
          e.stopPropagation()
          walkNext()
        }}
      >
        {opening.next[LANG]}
        <span aria-hidden="true"> ›</span>
      </button>
    </div>
  )
}
