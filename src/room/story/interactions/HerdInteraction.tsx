import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { INTERACTION_TEXT } from '../../../content/loadStories'
import { hostOf } from '../animalStories'
import {
  HERD_START,
  herdComplete,
  herdCounterText,
  herdKeyRow,
  herdLift,
  herdProgress,
  herdStep,
  recordFact,
  type HerdState,
} from './interactionLogic'
import { SaigaShape } from './SaigaShape'

/** Keep the drag when the pointer leaves the field. Some pointers cannot be captured: then the drag just stays inside. */
function capture(e: PointerEvent<HTMLElement>) {
  try {
    e.currentTarget.setPointerCapture(e.pointerId)
  } catch {
    /* not capturable */
  }
}

/**
 * The saiga, scene 23: "Bring the herd back". Drag across the scene (or press the button): small
 * saiga silhouettes run along the path and stay. A counter climbs from 0 to the record number in
 * animals.json (with its source) as the screen fills.
 */
export function HerdInteraction({ onComplete }: { onComplete: () => void }) {
  const [herd, setHerd] = useState<HerdState>(HERD_START)
  const pressed = useRef(false)
  const presses = useRef(0)
  const field = useRef<HTMLDivElement>(null)
  const record = useMemo(() => recordFact(), [])

  const progress = herdProgress(herd)
  const finished = herdComplete(herd)
  const done = useRef(onComplete)
  useEffect(() => {
    done.current = onComplete
  })
  useEffect(() => {
    if (!finished) return
    const id = window.setTimeout(() => done.current(), 1400) // a moment to see the full steppe
    return () => window.clearTimeout(id)
  }, [finished])

  const local = (e: PointerEvent) => {
    const r = field.current?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }
  const press = (e: PointerEvent<HTMLDivElement>) => {
    capture(e)
    pressed.current = true
    setHerd((h) => herdStep(herdLift(h), local(e)))
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!pressed.current) return
    const p = local(e)
    setHerd((h) => herdStep(h, p))
  }
  const lift = () => {
    pressed.current = false
    setHerd(herdLift)
  }
  const keyboardRow = () => {
    const r = field.current?.getBoundingClientRect()
    const press = presses.current++
    setHerd((h) => herdKeyRow(h, press, r?.width ?? window.innerWidth, r?.height ?? window.innerHeight))
  }

  const counter = record ? herdCounterText(progress, record.millions) : null
  return (
    <>
      <div
        ref={field}
        className="story-herd__field"
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        {herd.runners.map((r, i) => (
          <span
            key={i}
            className="story-run"
            style={{ left: r.x, top: r.y, width: 84 * r.size, height: 56 * r.size, ['--dir' as string]: r.dir }}
          >
            <span className="story-run__go">
              <SaigaShape flip={r.dir === -1} />
            </span>
          </span>
        ))}
      </div>

      {counter && record && (
        <div className="story-herd__counter" role="img" aria-label={`${counter}. ${record.fact.text.en}`}>
          <strong>{counter}</strong>
          <a href={record.fact.source} target="_blank" rel="noopener noreferrer">
            {hostOf(record.fact.source)}
          </a>
        </div>
      )}

      <button type="button" className="room-button story-interaction__action" onClick={keyboardRow} disabled={finished}>
        {INTERACTION_TEXT.herd.title}
      </button>
    </>
  )
}
