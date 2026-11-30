import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { LANG } from '../content/lang'
import { useStage } from '../opening/openingStore'
import { getWalkTarget } from '../walk/walkInput'
import { dismissHallHint, hasMoved, isHallHintDismissed, subscribeHallHint } from './hallHintState'
import { hallHintText, isTouchDevice } from './hintText'
import './hallHint.css'

/** A mouse with a scrolling wheel. */
function MouseIcon() {
  return (
    <svg className="hall-hint__icon" viewBox="0 0 28 44" width="28" height="44" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="24" height="40" rx="12" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect className="hall-hint__wheel" x="12.5" y="9" width="3" height="9" rx="1.5" fill="currentColor" />
    </svg>
  )
}

/** A finger swiping up. */
function SwipeIcon() {
  return (
    <svg className="hall-hint__icon" viewBox="0 0 28 44" width="28" height="44" aria-hidden="true" focusable="false">
      <path d="M14 6v32M7 13l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
      <circle className="hall-hint__finger" cx="14" cy="34" r="5" fill="currentColor" />
    </svg>
  )
}

/**
 * On the first arrival in the hall: a small animated hint at the bottom centre. A mouse with a
 * scrolling wheel and "Scroll or press → to walk" (a swipe and "Swipe up to walk" on touch). It
 * goes away at the first move and never returns.
 */
export function HallHint() {
  const stage = useStage()
  const dismissed = useSyncExternalStore(subscribeHallHint, isHallHintDismissed)
  const [touch] = useState(isTouchDevice)
  const baseline = useRef<number | null>(null)
  const inHall = stage === 'hall'

  useEffect(() => {
    if (!inHall || dismissed) return
    baseline.current = getWalkTarget()
    let raf = 0
    const check = () => {
      raf = requestAnimationFrame(check)
      if (hasMoved(baseline.current, getWalkTarget())) dismissHallHint()
    }
    raf = requestAnimationFrame(check)
    return () => cancelAnimationFrame(raf)
  }, [inHall, dismissed])

  if (!inHall || dismissed) return null
  return (
    <div className="hall-hint" role="note">
      {touch ? <SwipeIcon /> : <MouseIcon />}
      <p>{hallHintText(touch, LANG)}</p>
    </div>
  )
}
