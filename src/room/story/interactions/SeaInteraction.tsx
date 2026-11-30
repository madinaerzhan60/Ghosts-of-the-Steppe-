import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { STORY_UI } from '../../../content/loadStories'
import { BLOBS, BLOB_COUNT, SEA_START, seaBrightness, seaComplete, seaCount, seaRemove, type SeaState } from './interactionLogic'

/**
 * The seal, scene 32: "Clean the sea". Five dark patches of oil and plastic float on the water.
 * Click, tap or swipe each one (or focus it and press Enter) and it dissolves into bubbles. Every
 * patch removed makes the scene a fifth brighter; at 5 of 5 the story goes on.
 */
export function SeaInteraction({ onComplete }: { onComplete: () => void }) {
  const [sea, setSea] = useState<SeaState>(SEA_START)
  const field = useRef<HTMLDivElement>(null)
  const blobs = useRef<Array<HTMLButtonElement | null>>([])
  const done = useRef(onComplete)
  useEffect(() => {
    done.current = onComplete
  })
  const finished = seaComplete(sea)
  useEffect(() => {
    if (!finished) return
    const id = window.setTimeout(() => done.current(), 1200) // the bubbles rise, the water is clear
    return () => window.clearTimeout(id)
  }, [finished])

  const remove = (i: number) => setSea((s) => seaRemove(s, i))

  // A swipe: while the pointer is down, every patch it passes over is cleared.
  const swipe = (e: PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0) return
    blobs.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      if (Math.hypot(dx, dy) < r.width / 2) remove(i)
    })
  }

  return (
    <>
      <div className="story-sea__dim" style={{ opacity: 0.55 * (1 - seaBrightness(sea)) }} aria-hidden="true" />
      <div ref={field} className="story-sea__field" onPointerMove={swipe} onPointerDown={swipe}>
        {BLOBS.map((b, i) => {
          const gone = sea.removed[i]!
          return (
            <button
              key={i}
              ref={(el) => {
                blobs.current[i] = el
              }}
              type="button"
              className={gone ? 'story-blob is-gone' : 'story-blob'}
              style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: b.size, height: b.size * 0.62, ['--drift' as string]: `${b.drift}px`, ['--delay' as string]: `${-i * 1.3}s` } as CSSProperties}
              aria-label={`Dark patch ${i + 1} of ${BLOB_COUNT}`}
              disabled={gone}
              onPointerDown={() => remove(i)}
              onClick={() => remove(i)}
            >
              <svg viewBox="0 0 100 62" width="100%" height="100%" aria-hidden="true" focusable="false">
                <path d="M14 34 Q6 18 28 14 Q40 2 58 10 Q82 4 90 24 Q98 44 74 54 Q54 62 34 54 Q14 52 14 34Z" />
              </svg>
              {gone &&
                Array.from({ length: 7 }, (_, k) => (
                  <i key={k} className="story-bubble" style={{ ['--bx' as string]: `${(k - 3) * 11}px`, ['--bd' as string]: `${k * 0.07}s` } as CSSProperties} />
                ))}
            </button>
          )
        })}
      </div>
      <p className="story-sea__count" role="status" aria-live="polite">
        {seaCount(sea)} / {BLOB_COUNT} {STORY_UI.cleared}
      </p>
    </>
  )
}
