import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { INTERACTION_TEXT } from '../../../content/loadStories'
import { anySceneFiles, hostOf } from '../animalStories'
import { playHeartbeat, setHooves, stopHeartSounds } from '../heartSound'
import { canUseVideo } from '../storyAssets'
import {
  aliveMix,
  COUNT_SECONDS,
  coverPoint,
  HEART_POINT,
  HEART_START,
  heartBeat,
  heartComplete,
  HEARTBEATS,
  hoofLevel,
  recordCounterText,
  recordFact,
  type HeartState,
} from './interactionLogic'

/** The scene that comes alive, step by step, over the grey one. */
const ALIVE_SCENE = '23-saiga-back'
const GREY_SCENE = '22-saiga-almost-gone'
/** After the counter has reached the record, a moment to read it before the story goes on, ms. */
const HOLD_MS = 2600

/**
 * The saiga, scene 22 -> 23: "Heartbeat of the steppe". One lonely saiga with a softly glowing heart.
 * Every tap or click (or Enter / Space on the heart) is a heartbeat: a low thump, and the grey steppe
 * crossfades a step toward the living one of scene 23 while the hooves of the herd grow louder. After
 * eight beats the steppe is alive and the counter climbs to the record number from animals.json, with
 * its source.
 */
export function HeartbeatInteraction({ onComplete }: { onComplete: () => void }) {
  const [heart, setHeart] = useState<HeartState>(HEART_START)
  const heartRef = useRef<HeartState>(HEART_START)
  const [pulse, setPulse] = useState(0)
  const [count, setCount] = useState(0)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const record = useMemo(() => recordFact(), [])
  const finished = heartComplete(heart)
  const done = useRef(onComplete)
  useEffect(() => {
    done.current = onComplete
  })

  // The picture on screen is the video's first frame (16:9) or the still (3:2): the heart sits on her chest in either.
  const framing = useMemo(() => {
    const video = canUseVideo() && !!anySceneFiles(GREY_SCENE).poster
    const alive = anySceneFiles(ALIVE_SCENE)
    return {
      aspect: video ? 16 / 9 : 3 / 2,
      point: video ? HEART_POINT.poster : HEART_POINT.still,
      alive: video && alive.poster ? alive.poster : alive.image,
    }
  }, [])
  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      stopHeartSounds()
    }
  }, [])
  const at = coverPoint(framing.point.u, framing.point.v, framing.aspect, vp)

  const beat = () => {
    const next = heartBeat(heartRef.current, performance.now())
    if (next === heartRef.current) return
    heartRef.current = next
    setHeart(next)
    setPulse((p) => p + 1)
    playHeartbeat()
    setHooves(hoofLevel(next))
  }

  // Eight beats: the counter climbs to the record, then the story goes on.
  useEffect(() => {
    if (!finished) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1000 / COUNT_SECONDS)
      setCount(p)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const id = window.setTimeout(() => done.current(), COUNT_SECONDS * 1000 + HOLD_MS)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(id)
    }
  }, [finished])

  const mix = aliveMix(heart)
  const counter = record && finished ? recordCounterText(count, record.millions) : null
  const label = INTERACTION_TEXT.heartbeat.beats.replace('{n}', String(heart.beats)).replace('{total}', String(HEARTBEATS))

  return (
    <>
      {/* The living steppe, one step more with every beat */}
      <div className="story-heart__alive" style={{ backgroundImage: `url("${framing.alive}")`, opacity: mix }} aria-hidden="true" />
      {/* Anywhere on the picture counts as a beat */}
      <div className="story-heart__field" onPointerDown={beat} aria-hidden="true" />
      {!finished && (
        <button
          type="button"
          className="story-heart"
          style={{ left: at.x, top: at.y, '--beat': mix } as CSSProperties}
          onClick={beat}
          aria-label={`${INTERACTION_TEXT.heartbeat.beat}. ${label}`}
        >
          {/* Keyed by the beat, so its pulse animation starts again (the button keeps its focus) */}
          <span key={pulse} className="story-heart__core" />
        </button>
      )}
      <p className="story-heart__count" aria-live="polite">
        {label}
      </p>
      {counter && record && (
        <div className="story-herd__counter story-heart__record" role="img" aria-label={`${counter}. ${record.fact.text.en}`}>
          <strong>{counter}</strong>
          <a href={record.fact.source} target="_blank" rel="noopener noreferrer">
            {hostOf(record.fact.source)}
          </a>
        </div>
      )}
    </>
  )
}
