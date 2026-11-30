import { useEffect, useRef, useState } from 'react'
import { LANG } from '../content/lang'
import opening from '../content/opening.json' with { type: 'json' }
import { UkiBuddy } from '../guide/UkiBuddy'
import { preloadForOpening } from './preloader'
import './loading.css'

/**
 * The first screen: deep indigo, Üki hovering with his lantern, a thin progress bar and
 * "Waking the museum… 63%". It lets the opening in when everything is loaded, or after 15 s anyway.
 */
export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const [percent, setPercent] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    let alive = true
    let timer = 0
    void preloadForOpening((p) => alive && setPercent(p)).then(() => {
      if (!alive) return
      setLeaving(true) // fade out, then the opening takes over
      timer = window.setTimeout(() => done.current(), 700)
    })
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [])

  const text = `${opening.loading[LANG]} ${percent}%`
  return (
    <div className={leaving ? 'loading is-leaving' : 'loading'} role="status" aria-live="polite">
      <UkiBuddy at={{ x: 0.5, y: 0.42 }} height={Math.min(220, window.innerHeight * 0.3)} />
      <div className="loading__bottom">
        <div className="loading__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={opening.loading[LANG]}>
          <div className="loading__fill" style={{ transform: `scaleX(${percent / 100})` }} />
        </div>
        <p className="loading__text">{text}</p>
      </div>
    </div>
  )
}
