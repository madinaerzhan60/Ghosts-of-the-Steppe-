import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { REDUCED_MOTION } from '../config/quality'
import { trapFlash, trapNight, trapStep, TRAP_TOTAL, type TrapStep } from './trapTimeline'
import { ROOM_TEXT } from './roomText'
import { TRAP_PHOTO } from './story/storyScenes'

const T = ROOM_TEXT.cameraTrap

/**
 * The camera trap at work, over the autumn slope: a day -> night tint for 3 s, a soft white flash, then
 * the photo drops onto the scene as a print (white border, slightly turned) with its caption.
 * Reduced motion: the photo is simply there. `onDone` is called once the photo has landed.
 */
export function CameraTrap({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<TrapStep>(() => trapStep(0, REDUCED_MOTION))
  const tint = useRef<HTMLDivElement>(null)
  const flash = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    if (REDUCED_MOTION) {
      done.current()
      return
    }
    const start = performance.now()
    let raf = 0
    const frame = (now: number) => {
      const t = (now - start) / 1000
      tint.current?.style.setProperty('--night', trapNight(t).toFixed(3))
      flash.current?.style.setProperty('opacity', trapFlash(t).toFixed(3))
      setStep(trapStep(t))
      if (t >= TRAP_TOTAL) {
        done.current()
        return
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  const showPhoto = step === 'drop' || step === 'done'
  return (
    <div className="room-trap" aria-live="polite">
      <div ref={tint} className="room-trap__tint" style={{ '--night': REDUCED_MOTION ? 1 : 0 } as CSSProperties} aria-hidden="true" />
      <div ref={flash} className="room-trap__flash" aria-hidden="true" />
      {showPhoto && (
        <figure className={REDUCED_MOTION ? 'room-trap__print is-still' : 'room-trap__print'}>
          <img src={TRAP_PHOTO} alt={T.photoAlt} draggable={false} />
          <figcaption>{T.caption}</figcaption>
        </figure>
      )}
    </div>
  )
}
