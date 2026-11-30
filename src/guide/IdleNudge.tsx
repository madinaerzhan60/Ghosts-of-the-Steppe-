import { useEffect, useRef } from 'react'
import { getStage, openingLive } from '../opening/openingStore'
import { CASES } from '../scene/layout'
import { spotForCamera } from './guideSpots'
import { cueWonder, IDLE_START, idleInput, idleStep, type IdleState } from './idleRules'

const TICK_MS = 500
const INPUTS = ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart'] as const

type Props = {
  /** Üki may speak now (in the hall, no story open, not already talking). */
  maySpeak: boolean
  /** Say the line (the head tilt and blink are cued here). */
  onNudge: () => void
}

/**
 * Watches for a quiet visitor: after 20 s without any input at a stop, Üki tilts his head, blinks and
 * asks "Can you hear the steppe?" (once per stop). Draws nothing.
 */
export function IdleNudge({ maySpeak, onNudge }: Props) {
  const state = useRef<IdleState>(IDLE_START)
  const live = useRef({ maySpeak, onNudge })
  useEffect(() => {
    live.current = { maySpeak, onNudge }
  })

  useEffect(() => {
    const reset = () => {
      state.current = idleInput(state.current)
    }
    for (const type of INPUTS) window.addEventListener(type, reset, { passive: true })
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const dt = (now - last) / 1000
      last = now
      const inHall = getStage() === 'hall' && !document.hidden
      const stop = inHall ? String(spotForCamera(openingLive.cameraZ, CASES.map((c) => c.z))) : null
      const { state: next, fire } = idleStep(state.current, dt, stop, inHall && live.current.maySpeak)
      // While Üki may not speak, the quiet starts over: he never interrupts.
      state.current = live.current.maySpeak ? next : idleInput(next)
      if (fire) {
        cueWonder()
        live.current.onNudge()
      }
    }, TICK_MS)
    return () => {
      window.clearInterval(id)
      for (const type of INPUTS) window.removeEventListener(type, reset)
    }
  }, [])
  return null
}
