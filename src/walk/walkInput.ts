// Walking input: wheel / trackpad, touch swipes, arrow keys and the Next / Back buttons all
// move the visitor to the NEXT or PREVIOUS resting point (a "stop"), one at a time. A stop is
// never skipped. The camera follows the target with damping (CameraRig). Positions are measured
// in "pages" (see scene/cameraPath).
//
// Discrete "intents" (a wheel gesture, a swipe, a key, Next) are broadcast separately, so the
// dialogue can use them to show the next line.

import { useSyncExternalStore } from 'react'
import { adjacentStop, createStepGate, directionOf, type Direction } from './steps.ts'

const state = {
  target: 0,
  min: 0,
  max: 0,
  /** True once the visitor has moved forward at all (hides the "scroll to walk" hint). */
  started: false,
}

let stops: readonly number[] = []
const intentListeners = new Set<() => void>()
const changeListeners = new Set<() => void>()

const SWIPE_MIN_PX = 40 // a swipe shorter than this is a tap or a wobble

function emitIntent() {
  intentListeners.forEach((l) => l())
}

/** While locked (a story is open), the visitor cannot walk. */
let locked = false
export function setWalkLocked(value: boolean) {
  locked = value
}

function setTarget(value: number) {
  if (locked) return
  const next = Math.min(state.max, Math.max(state.min, value))
  if (next === state.target) return
  state.target = next
  if (!state.started && state.target > 0.02) state.started = true
  changeListeners.forEach((l) => l())
}

/** Current target, pages. */
export function getWalkTarget() {
  return state.target
}

/** Walk to a point (pages), within the current limits. */
export function walkTo(pages: number) {
  setTarget(pages)
}

/** The walk is gated by the opening (e.g. stopped at the closed doors). */
export function setWalkLimits(min: number, max: number) {
  state.min = min
  state.max = Math.max(min, max)
  setTarget(state.target)
}

/** Resting points along the walk (pages). */
export function setWalkStops(values: readonly number[]) {
  stops = [...values].sort((a, b) => a - b)
}

/** The stop next to the current target in one direction, within the limits. */
export function canStep(dir: Direction): boolean {
  return adjacentStop(stops, state.target, dir, state.min, state.max) !== state.target
}

function step(dir: Direction) {
  setTarget(adjacentStop(stops, state.target, dir, state.min, state.max))
}

/** Move to the next resting point (and count as an intent). */
export function walkNext() {
  step(1)
  emitIntent()
}

/** Move to the previous resting point. */
export function walkPrevious() {
  step(-1)
}

export function onWalkIntent(listener: () => void): () => void {
  intentListeners.add(listener)
  return () => {
    intentListeners.delete(listener)
  }
}

const subscribeChange = (l: () => void) => {
  changeListeners.add(l)
  return () => {
    changeListeners.delete(l)
  }
}

/** Whether there is a stop to walk to in one direction (for the Next / Back buttons). */
export function useCanStep(dir: Direction): boolean {
  return useSyncExternalStore(subscribeChange, () => canStep(dir))
}

/** The walk target, pages. */
export function useWalkTarget(): number {
  return useSyncExternalStore(subscribeChange, () => state.target)
}

export function useWalkStarted(): boolean {
  return useSyncExternalStore(
    (l) => {
      changeListeners.add(l)
      return () => {
        changeListeners.delete(l)
      }
    },
    () => state.started,
  )
}

const isTextField = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest('input, select, textarea')
const isControl = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest('button, a, input, select, textarea')

/** Attach the window listeners once; returns a cleanup function. */
export function attachWalkInput(): () => void {
  const gate = createStepGate()
  let touchStart: { x: number; y: number } | null = null
  let touchEnd: { x: number; y: number } | null = null

  const onWheel = (e: WheelEvent) => {
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY
    const dir = directionOf(px)
    if (dir === 0 || !gate.accept(performance.now(), Math.abs(px))) return
    if (dir === 1) walkNext()
    else walkPrevious()
  }

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0]
    touchStart = t ? { x: t.clientX, y: t.clientY } : null
    touchEnd = touchStart
  }
  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0]
    if (t) touchEnd = { x: t.clientX, y: t.clientY }
  }
  // One swipe = one stop: finger up walks forward, finger down walks back.
  const onTouchEnd = () => {
    if (touchStart && touchEnd) {
      const dy = touchStart.y - touchEnd.y
      const dx = touchStart.x - touchEnd.x
      if (Math.abs(dy) >= SWIPE_MIN_PX && Math.abs(dy) > Math.abs(dx) && gate.accept(performance.now(), Math.abs(dy))) {
        if (dy > 0) walkNext()
        else walkPrevious()
      }
    }
    touchStart = null
    touchEnd = null
  }

  const onKey = (e: KeyboardEvent) => {
    if (isTextField(e.target) || e.repeat) return
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        walkNext()
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        walkPrevious()
        break
      case 'PageDown':
        e.preventDefault()
        walkNext()
        break
      case 'PageUp':
        e.preventDefault()
        walkPrevious()
        break
      case ' ':
      case 'Enter':
        if (isControl(e.target)) return // let focused buttons handle Space / Enter
        e.preventDefault()
        walkNext()
        break
    }
  }

  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: true })
  window.addEventListener('touchend', onTouchEnd, { passive: true })
  window.addEventListener('keydown', onKey)
  return () => {
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchmove', onTouchMove)
    window.removeEventListener('touchend', onTouchEnd)
    window.removeEventListener('keydown', onKey)
  }
}
