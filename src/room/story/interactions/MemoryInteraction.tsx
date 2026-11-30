import { useEffect, useMemo, useRef, useState } from 'react'
import { INTERACTION_TEXT } from '../../../content/loadStories'
import { anySceneFiles } from '../animalStories'
import { canUseVideo } from '../storyAssets'
import {
  MEMORY_CLOSE_SECONDS,
  MEMORY_START,
  memoryClosing,
  memoryComplete,
  memoryKeyPath,
  memoryRadius,
  memorySweep,
  type MemoryState,
  type Pt,
} from './interactionLogic'

/** The scene under the lantern: the past, with the tiger. Framed like the scene on screen (video or still). */
const PAST_SCENE = '11-tiger-home'
/** How quickly the lantern catches up with the pointer (per second): smooth, never jumpy. */
const FOLLOW = 7
/** One arrow key press moves the lantern this share of the screen. */
const ARROW_STEP = 0.08

/**
 * The tiger, scene 12: "The last memory". The empty forest of today, darkened. The pointer (or finger)
 * is a lantern: inside its soft circle the same place is seen as it was, with the tiger. Once the visitor
 * has lit about 60% of the picture, the circle slowly closes and the past fades away.
 * Keyboard: arrow keys move the lantern, and "Move the lantern" walks it to its next stop.
 */
export function MemoryInteraction({ onComplete }: { onComplete: () => void }) {
  const layer = useRef<HTMLDivElement>(null)
  const target = useRef<Pt>({ x: window.innerWidth / 2, y: window.innerHeight * 0.55 })
  const keyStop = useRef(0)
  const [closing, setClosing] = useState(false)
  const done = useRef(onComplete)
  useEffect(() => {
    done.current = onComplete
  })

  const past = useMemo(() => {
    const files = anySceneFiles(PAST_SCENE)
    return canUseVideo() && files.poster ? files.poster : files.image
  }, [])

  useEffect(() => {
    let state: MemoryState = MEMORY_START
    let pos: Pt = { ...target.current }
    let raf = 0
    let last = 0
    let closeFrom: number | null = null
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      const vp = { w: window.innerWidth, h: window.innerHeight }
      const k = 1 - Math.exp(-FOLLOW * dt)
      const next = { x: pos.x + (target.current.x - pos.x) * k, y: pos.y + (target.current.y - pos.y) * k }
      let radius = memoryRadius(vp)
      let pastOpacity = 1
      if (closeFrom === null) {
        state = memorySweep(state, pos, next, vp)
        if (memoryComplete(state)) {
          closeFrom = now
          setClosing(true)
        }
      } else {
        const t = (now - closeFrom) / 1000
        const c = memoryClosing(t, radius)
        radius = c.radius
        pastOpacity = c.past
        if (t >= MEMORY_CLOSE_SECONDS) {
          cancelAnimationFrame(raf)
          done.current()
          return
        }
      }
      pos = next
      const el = layer.current
      if (el) {
        el.style.setProperty('--x', `${pos.x.toFixed(1)}px`)
        el.style.setProperty('--y', `${pos.y.toFixed(1)}px`)
        el.style.setProperty('--r', `${radius.toFixed(1)}px`)
        el.style.setProperty('--past', pastOpacity.toFixed(3))
      }
    }
    raf = requestAnimationFrame(frame)

    const onMove = (e: PointerEvent) => {
      // A mouse moves the lantern by hovering; a finger or pen by touching and dragging.
      if (e.pointerType !== 'mouse' && e.buttons === 0 && e.type === 'pointermove') return
      target.current = { x: e.clientX, y: e.clientY }
    }
    const onKey = (e: KeyboardEvent) => {
      const vp = { w: window.innerWidth, h: window.innerHeight }
      const step = ARROW_STEP * Math.max(vp.w, vp.h)
      const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
      const move = d[e.key]
      if (!move) return
      e.preventDefault()
      target.current = {
        x: Math.min(vp.w, Math.max(0, target.current.x + move[0] * step)),
        y: Math.min(vp.h, Math.max(0, target.current.y + move[1] * step)),
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  /** "Move the lantern": to the next stop of a slow zig-zag over the picture. */
  const walk = () => {
    const path = memoryKeyPath({ w: window.innerWidth, h: window.innerHeight })
    target.current = path[keyStop.current % path.length]!
    keyStop.current++
  }

  return (
    <>
      <div ref={layer} className={closing ? 'story-memory is-closing' : 'story-memory'} aria-hidden="true">
        <div className="story-memory__dark" />
        <div className="story-memory__past" style={{ backgroundImage: `url("${past}")` }} />
        <div className="story-memory__glow" />
      </div>
      {/* Takes the finger, so dragging moves the lantern instead of scrolling the page */}
      <div className="story-memory__field" aria-hidden="true" />
      <button type="button" className="room-button story-interaction__action" onClick={walk} disabled={closing}>
        {INTERACTION_TEXT.memory.move}
      </button>
    </>
  )
}
