import { useMemo, type CSSProperties } from 'react'
import { getCaseAnimal } from './animalInfo'
import { stageAtLeast, useStage } from '../opening/openingStore'
import { CASES } from '../scene/layout'
import { isFinaleUnlocked, progressText } from './lanternState'
import { useIsLit, useLitCount } from './useLantern'
import './lantern.css'

/** A small lantern: handle, caps, glass. Filled with the animal's color when it is lit. */
function LanternIcon({ caseId, color }: { caseId: string; color: string }) {
  const lit = useIsLit(caseId)
  return (
    <svg
      viewBox="0 0 14 20"
      width="14"
      height="20"
      className={lit ? 'progress-hud__lantern is-lit' : 'progress-hud__lantern'}
      style={{ '--animal': color } as CSSProperties}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4.5 4.5a2.5 2.5 0 0 1 5 0" fill="none" stroke="currentColor" strokeWidth="1" />
      <rect x="3" y="4.5" width="8" height="1.8" rx="0.6" fill="currentColor" />
      <rect x="3" y="15.2" width="8" height="1.8" rx="0.6" fill="currentColor" />
      <rect className="progress-hud__glass" x="3.6" y="6.3" width="6.8" height="8.9" rx="1.6" />
    </svg>
  )
}

/** Top centre, small: "1 of 4 remembered" and one lantern per animal. Visible inside the hall. */
export function ProgressHud() {
  const stage = useStage()
  const lit = useLitCount()
  const lanterns = useMemo(
    () => CASES.map((c) => ({ id: c.id, color: getCaseAnimal(c.id)?.color ?? '#ffffff' })),
    [],
  )
  const visible = stageAtLeast(stage, 'hall')
  const done = isFinaleUnlocked(lit, CASES.length)

  return (
    <div className={visible ? 'progress-hud is-visible' : 'progress-hud'} aria-hidden={!visible}>
      <span className="progress-hud__text" role="status" aria-live="polite">
        {progressText(lit, CASES.length)}
      </span>
      <span className={done ? 'progress-hud__lanterns is-done' : 'progress-hud__lanterns'}>
        {lanterns.map((l) => (
          <LanternIcon key={l.id} caseId={l.id} color={l.color} />
        ))}
      </span>
    </div>
  )
}
