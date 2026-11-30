import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { INTERACTION_TEXT } from '../../../content/loadStories'
import { LANTERN_START, lanternComplete, lanternStep, type LanternState } from './interactionLogic'

/**
 * The tiger, scene 13: "Hold the lantern". While the button is held (pointer, touch, Space or Enter)
 * a warm light grows from the middle and the dark fog thins out, showing the tigress. Let go and the fog
 * slowly comes back. After 3 seconds of holding it is done.
 */
export function LanternInteraction({ onComplete }: { onComplete: () => void }) {
  const fog = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const holding = useRef(false)
  const [held, setHeld] = useState(false)
  const done = useRef(onComplete)
  useEffect(() => {
    done.current = onComplete
  })

  useEffect(() => {
    let state: LanternState = LANTERN_START
    let raf = 0
    let last = 0
    let drawn = -1
    const frame = (now: number) => {
      const dt = last ? (now - last) / 1000 : 0
      last = now
      state = lanternStep(state, dt, holding.current)
      if (state.light !== drawn) {
        drawn = state.light
        const l = state.light
        // The hole in the fog grows with the light; the fog itself thins to nothing at 1.
        fog.current?.style.setProperty('--r', `${(10 + 95 * l).toFixed(1)}%`)
        fog.current?.style.setProperty('--o', (1 - l ** 1.2).toFixed(3))
        glow.current?.style.setProperty('--g', (0.18 + 0.8 * l).toFixed(3))
      }
      if (lanternComplete(state)) {
        done.current()
        return
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  const set = (on: boolean) => {
    holding.current = on
    setHeld(on)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault()
      set(true)
    }
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') set(false)
  }
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId) // keep the hold when the finger slides off the button
    } catch {
      /* not capturable */
    }
    set(true)
  }

  return (
    <>
      <div ref={fog} className="story-fog" aria-hidden="true" />
      <div ref={glow} className="story-fog-glow" aria-hidden="true" />
      <button
        type="button"
        className={held ? 'room-button story-interaction__hold is-held' : 'room-button story-interaction__hold'}
        aria-pressed={held}
        onPointerDown={onPointerDown}
        onPointerUp={() => set(false)}
        onPointerCancel={() => set(false)}
        onLostPointerCapture={() => set(false)}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={() => set(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {INTERACTION_TEXT.lantern.title}
      </button>
    </>
  )
}
