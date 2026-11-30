import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/700.css'
import { loadAnimals } from '../content/loadAnimals'
import { FINALE, POSTCARD } from '../content/script'
import { fundActions } from '../finale/finaleActions'
import { CASE_IDS, isLit } from '../lantern/lanternStore'
import { getVisitorName } from '../name/visitorName'
import { hostOf } from '../room/story/animalStories'
import { getLeopardEnding, trapPhotoTaken } from './endingStore'
import { PostcardBack } from './PostcardBack'
import { PostcardFront } from './PostcardFront'
import { browserDeps, prepareFallbackTab, savePostcard } from './postcardImage'
import { leanAngles, postcardData } from './postcardModel'
import './postcard.css'

type Props = {
  /** "Walk again". */
  onAgain: () => void
}

const REDUCED = typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)

/**
 * The last card: a postcard that flips (front: the picture, the name, the title, the stamps;
 * back: the cub's letter). It leans up to 8 degrees toward the mouse or the phone's tilt.
 * Under it: a link to each animal's fund, "Save postcard" and "Walk again".
 */
export function Postcard({ onAgain }: Props) {
  const animals = useMemo(() => loadAnimals(), [])
  const actions = useMemo(() => fundActions(animals), [animals])
  const data = useMemo(
    () =>
      postcardData({
        name: getVisitorName(),
        ending: getLeopardEnding(),
        litCaseIds: CASE_IDS.filter(isLit),
        animals,
        date: new Date(),
        trapPhoto: trapPhotoTaken(),
      }),
    [animals],
  )

  const [flipped, setFlipped] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const lean = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const flip = useRef<HTMLButtonElement>(null)

  // Keyboard visitors land on "Flip"; Escape walks the hall again.
  useEffect(() => {
    flip.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAgain()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onAgain])

  // The lean: toward the mouse, or with the phone's tilt. Never more than 8 degrees.
  useEffect(() => {
    if (REDUCED) return
    const apply = (x: number, y: number) => {
      const a = leanAngles(x, y)
      if (lean.current) lean.current.style.transform = `rotateX(${a.rotateX.toFixed(2)}deg) rotateY(${a.rotateY.toFixed(2)}deg)`
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = stage.current?.getBoundingClientRect()
      if (!r) return
      apply(((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 2, ((e.clientY - (r.top + r.height / 2)) / window.innerHeight) * 2)
    }
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return
      apply(e.gamma / 30, (e.beta - 45) / 30)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('deviceorientation', onTilt, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [])

  const toggle = useCallback(() => {
    setFlipped((f) => !f)
    // iPhones ask for permission to read the tilt, and only after a tap.
    const ask = (window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission
    if (typeof ask === 'function') void ask().catch(() => undefined)
  }, [])

  const save = async () => {
    setSaving(true)
    setFailed(false)
    const tab = prepareFallbackTab() // before the first await: only the click may open a tab
    const result = await savePostcard(data, browserDeps, tab)
    setSaving(false)
    setFailed(result === 'failed')
  }

  return (
    <section className="postcard-view" role="dialog" aria-modal="true" aria-label="Your postcard">
      <div ref={stage} className="pc-stage">
        <div ref={lean} className="pc-lean">
          <div className={flipped ? 'pc-flip is-flipped' : 'pc-flip'} onClick={toggle}>
            <div className="pc-face pc-front" aria-label={POSTCARD.frontLabel} inert={flipped}>
              <PostcardFront data={data} />
            </div>
            <div className="pc-face pc-back" aria-label={POSTCARD.backLabel} inert={!flipped}>
              <PostcardBack data={data} />
            </div>
          </div>
        </div>
      </div>

      <button ref={flip} type="button" className="room-button room-button--quiet pc-flip-button" aria-pressed={flipped} onClick={toggle}>
        {POSTCARD.flip}
      </button>

      {actions.length > 0 && (
        <ul className="pc-actions" aria-label={FINALE.actionsTitle}>
          {actions.map((a) => (
            <li key={a.animalId} style={{ borderLeftColor: a.color }}>
              <span className="pc-actions__animal">{a.animalName}</span>
              <a href={a.url} target="_blank" rel="noopener noreferrer">
                {a.label}
              </a>
              <span className="pc-actions__host">{hostOf(a.url)}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="pc-buttons">
        <button type="button" className="room-button room-button--primary" disabled={saving} onClick={() => void save()}>
          {saving ? POSTCARD.saving : FINALE.save}
        </button>
        <button type="button" className="room-button" onClick={onAgain}>
          {FINALE.again}
        </button>
      </div>
      <p className="visually-hidden" role="status">
        {failed ? POSTCARD.saveFailed : ''}
      </p>
      {failed && <p className="pc-error">{POSTCARD.saveFailed}</p>}
    </section>
  )
}
