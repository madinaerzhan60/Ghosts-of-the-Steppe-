import type { CSSProperties } from 'react'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { animalColor } from '../content/animalColor'
import { REDUCED_MOTION } from '../config/quality'
import { setLeopardEnding, setTrapPhotoTaken } from '../postcard/endingStore'
import { trapOffered } from './trapTimeline'
import { CameraTrap } from './CameraTrap'
import { chapterLive, titleElapsed } from './chapterLive'
import { titleEndSeconds, titleTotalSeconds } from './chapterTimeline'
import { DecisionCards } from './DecisionCards'
import { epilogue, type Choice } from './decisions'
import { Ending } from './Ending'
import { beatSeconds } from './captionTiming'
import { LeopardLine } from './LeopardLine'
import { flowReducer, INITIAL_FLOW } from './roomFlow'
import { seasonTitle } from './seasonTitle'
import { StoryScene } from './story/StoryScene'
import { StoryTitle } from './story/StoryTitle'
import { storyFor } from './story/storyScenes'
import { ROOM_TEXT } from './roomText'
import './room.css'

/** After the last epilogue line has appeared: time to read it, then the lines fade. */
const LAST_LINE_HOLD_MS = 4200
/** Fade of the lines (see room.css), then the final image is held in silence. */
const LINES_FADE_MS = 1500
const SILENCE_MS = 3000
/** How long Üki's line stays before the summary fades in. */
const BRIDGE_MS = 7000

const lineBeatMs = (lines: readonly string[]) => beatSeconds(lines) * 1000

/** The snow leopard's story: a prologue, four seasons of decisions, an epilogue, and what people really did. */
export function DecisionRoom({ onExit }: { /** Opened from the hall: lets the visitor go back to it. */ onExit?: () => void }) {
  const [flow, dispatch] = useReducer(flowReducer, INITIAL_FLOW)
  /** True once the epilogue's lines have faded: the final image is held in silence. */
  const [silent, setSilent] = useState(false)
  const story = useMemo(() => storyFor(flow.phase, flow.choices), [flow.phase, flow.choices])
  const mood = epilogue(flow.choices)
  const index = flow.phase === 'choosing' || flow.phase === 'title' ? flow.choices.length : flow.choices.length - 1

  // Autumn, rangers and camera traps (B): the visitor sets the trap before the reaction is told.
  // 'offer' = the button is up, 'running' = the trap is at work, 'done' = the photo is on the scene, 'skipped'.
  const offered = trapOffered(flow.phase, flow.choices)
  const [trap, setTrap] = useState<'offer' | 'running' | 'done' | 'skipped'>('offer')
  const trapKey = `${flow.phase}-${flow.choices.length}`
  const [trapFor, setTrapFor] = useState(trapKey)
  if (trapFor !== trapKey) {
    setTrapFor(trapKey)
    setTrap('offer')
  }
  const trapWaiting = offered && (trap === 'offer' || trap === 'running')

  // The lines on screen now. Silence and the ending have none.
  const lines = useMemo<readonly string[] | null>(() => {
    switch (flow.phase) {
      case 'prologue':
        return ROOM_TEXT.prologue
      case 'reacting':
        if (trapWaiting) return null // the reaction is told once the trap has done its work
        return ROOM_TEXT.decisions[index]!.reaction[flow.choices[flow.choices.length - 1] as Choice]
      case 'epilogue':
        return silent ? null : ROOM_TEXT.epilogue[mood]
      case 'bridge':
        return [ROOM_TEXT.bridge]
      default:
        return null
    }
  }, [flow, index, mood, silent, trapWaiting])

  // Each season opens with its chapter title. It ends by itself (a timer) or when the visitor skips it.
  const titleTimer = useRef<number | undefined>(undefined)
  const titleText = flow.phase === 'title' ? seasonTitle(flow.choices.length) : null
  useEffect(() => {
    if (flow.phase !== 'title') return
    const season = flow.choices.length
    chapterLive.season = season
    chapterLive.startedAt = performance.now() / 1000
    chapterLive.skipAt = null
    titleTimer.current = window.setTimeout(() => dispatch({ type: 'advance' }), titleTotalSeconds(REDUCED_MOTION) * 1000)
    return () => {
      window.clearTimeout(titleTimer.current)
      chapterLive.season = null
      chapterLive.skipAt = null
    }
  }, [flow.phase, flow.choices.length])

  /** Skip (button or Escape): the title finishes in 0.6 s from what is on screen, with no jump. */
  const skipTitle = useCallback(() => {
    if (chapterLive.season === null || chapterLive.skipAt !== null) return
    const at = Math.max(0, titleElapsed())
    chapterLive.skipAt = at
    window.clearTimeout(titleTimer.current)
    const wait = Math.max(0, titleEndSeconds(at, REDUCED_MOTION) - at)
    titleTimer.current = window.setTimeout(() => dispatch({ type: 'advance' }), wait * 1000)
  }, [])
  useEffect(() => {
    if (flow.phase !== 'title') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') skipTitle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flow.phase, skipTitle])

  // The postcard at the very end says how the leopard's story ended.
  useEffect(() => {
    if (flow.phase === 'epilogue') setLeopardEnding(mood)
  }, [flow.phase, mood])

  // Epilogue: lines, then 3 seconds of silence with only the final image, then Üki.
  useEffect(() => {
    if (flow.phase !== 'epilogue') return
    const epilogueLines = ROOM_TEXT.epilogue[mood]
    const hide = window.setTimeout(() => setSilent(true), lineBeatMs(epilogueLines) + LAST_LINE_HOLD_MS)
    const next = window.setTimeout(
      () => dispatch({ type: 'advance' }),
      lineBeatMs(epilogueLines) + LAST_LINE_HOLD_MS + LINES_FADE_MS + SILENCE_MS,
    )
    return () => {
      window.clearTimeout(hide)
      window.clearTimeout(next)
    }
  }, [flow.phase, mood])

  // Üki's line, then the summary.
  useEffect(() => {
    if (flow.phase !== 'bridge') return
    const id = window.setTimeout(() => dispatch({ type: 'advance' }), BRIDGE_MS)
    return () => window.clearTimeout(id)
  }, [flow.phase])

  const choose = useCallback((choice: Choice) => dispatch({ type: 'choose', choice }), [])
  const waiting = flow.phase === 'prologue' || (flow.phase === 'reacting' && !trapWaiting)

  return (
    <StoryScene story={story}>
      {titleText && <StoryTitle text={titleText} />}

      <div className="room-ui" style={{ '--animal': animalColor('snow-leopard') } as CSSProperties}>
        {/* The big letters are decoration: screen readers hear the season name. */}
        <p className="visually-hidden" aria-live="polite">
          {flow.phase === 'title' ? ROOM_TEXT.decisions[index]?.season : ''}
        </p>

        {flow.phase === 'choosing' && <DecisionCards key={index} index={index} onChoose={choose} />}

        {offered && (trap === 'running' || trap === 'done') && (
          <CameraTrap
            onDone={() => {
              setTrap('done')
              setTrapPhotoTaken(true)
            }}
          />
        )}
        {offered && trap === 'offer' && (
          <div className="room-trap__offer">
            <button type="button" className="room-button room-button--primary" autoFocus onClick={() => setTrap('running')}>
              {ROOM_TEXT.cameraTrap.set}
            </button>
            <button type="button" className="room-skip room-trap__skip" onClick={() => setTrap('skipped')}>
              {ROOM_TEXT.cameraTrap.skipStep}
            </button>
          </div>
        )}

        {flow.phase !== 'ending' && (
          <LeopardLine
            lines={lines}
            speaker={flow.phase === 'bridge' ? ROOM_TEXT.guide : ROOM_TEXT.speaker}
            tone={flow.phase === 'bridge' ? 'guide' : 'leopard'}
          />
        )}

        {waiting && (
          <button
            key={flow.phase + flow.choices.length}
            type="button"
            className="room-button room-continue"
            // Appears once the last line has started; focus follows so keyboard visitors keep their place.
            style={{ animationDelay: `${beatSeconds(lines ?? []) + 0.4}s` }}
            onAnimationStart={(e) => e.currentTarget.focus({ preventScroll: true })}
            onClick={() => dispatch({ type: 'continue' })}
          >
            {ROOM_TEXT.continue}
          </button>
        )}

        {flow.phase === 'title' && (
          <button type="button" className="room-skip" onClick={skipTitle}>
            {ROOM_TEXT.skip}
          </button>
        )}

        {(flow.phase === 'epilogue' || flow.phase === 'bridge') && (
          <button type="button" className="room-skip" onClick={() => dispatch({ type: 'advance' })}>
            {ROOM_TEXT.skip}
          </button>
        )}

        {flow.phase === 'ending' && <Ending
            onBack={onExit}
            onAgain={() => {
              setSilent(false)
              dispatch({ type: 'restart' })
            }}
          />}
      </div>
    </StoryScene>
  )
}
