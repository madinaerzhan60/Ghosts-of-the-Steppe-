import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AwakePanel } from './awaken/AwakePanel'
import { leaveAwake } from './awaken/awakeStore'
import { useAwakeSnapshot } from './awaken/useAwake'
import { WakeButton } from './awaken/WakeButton'
import { enableSound } from './audio/ambience'
import { LIGHT_MODE } from './config/quality'
import { POKE_LINES, type ScriptLine } from './content/script'
import { DevPerf } from './dev/DevPerf'
import { SPOT, type GuideSpot } from './guide/guideSpots'
import { UkiGuide } from './guide/UkiGuide'
import { pickLine } from './guide/pokeLines'
import { useGuideVoice } from './guide/useGuideVoice'
import { useWelcomeDialogue } from './guide/useWelcomeDialogue'
import { advanceStage, getStage } from './opening/openingStore'
import { WALK_STOPS } from './scene/cameraPath'
import { Effects } from './scene/Effects'
import { CASES } from './scene/layout'
import { MuseumScene } from './scene/MuseumScene'
import { EnterButton } from './ui/EnterButton'
import { NextButton } from './ui/NextButton'
import { WalkHint } from './ui/WalkHint'
import { OpeningAnnouncer } from './ui/OpeningAnnouncer'
import { SoundButton } from './ui/SoundButton'
import { Subtitles } from './ui/Subtitles'
import { DecisionRoom } from './room/DecisionRoom'
import { AnimalStory } from './room/story/AnimalStory'
import { attachWalkInput, setWalkLocked, setWalkStops } from './walk/walkInput'

/** Device pixel ratio is capped here (Retina screens would otherwise render 4x the pixels). */
const MAX_DPR = 1.5
const MIN_DPR = 1

setWalkStops(WALK_STOPS)

export default function App() {
  // Adaptive resolution: start at 1.5x, drop toward 1x if the frame rate sags.
  const [dpr, setDpr] = useState(LIGHT_MODE ? 1 : MAX_DPR)
  const voice = useGuideVoice()
  const welcome = useWelcomeDialogue()
  const { speak } = voice
  const greeted = useRef(new Set<GuideSpot>())
  const awakening = useAwakeSnapshot()
  /** The snow leopard's decision room, opened from her awakened case. */
  const [roomOpen, setRoomOpen] = useState(false)
  /** The tiger's, saiga's or seal's short story (an animal id), opened from its awakened case. */
  const [storyOpen, setStoryOpen] = useState<string | null>(null)
  const overlayOpen = roomOpen || storyOpen !== null

  // While a case wakes (or the room is open) the visitor cannot walk.
  useEffect(() => {
    setWalkLocked(awakening.active !== null || overlayOpen)
  }, [awakening.active, overlayOpen])

  // Wheel / trackpad, touch, arrow keys -> walking (and "next line" during the welcome).
  useEffect(() => attachWalkInput(), [])

  // "Tap to begin": the first tap / click / key press enables sound (browsers require a gesture).
  useEffect(() => {
    const onFirst = () => enableSound()
    window.addEventListener('pointerdown', onFirst, { once: true })
    window.addEventListener('keydown', onFirst, { once: true })
    return () => {
      window.removeEventListener('pointerdown', onFirst)
      window.removeEventListener('keydown', onFirst)
    }
  }, [])

  // Üki's arrivals drive the welcome; in the hall it speaks once per case.
  const handleArrive = useCallback(
    (spot: GuideSpot) => {
      if (greeted.current.has(spot)) return
      greeted.current.add(spot)
      if (spot === SPOT.welcome) advanceStage('speak') // gathered in front of the visitor
      else if (spot === SPOT.door) advanceStage('open')
      else if (spot === SPOT.inside) return
      else speak(spot >= CASES.length ? 'end' : 'case')
    },
    [speak],
  )

  // Clicking Üki in the hall: a short random line (never the same one twice in a row).
  const lastPoke = useRef<ScriptLine | null>(null)
  const handlePoke = useCallback(() => {
    if (getStage() !== 'hall' || welcome.active || awakening.active) return
    lastPoke.current = pickLine(POKE_LINES, lastPoke.current)
    speak(lastPoke.current)
  }, [speak, welcome.active, awakening.active])

  return (
    <>
      <Canvas
        flat
        shadows={false}
        dpr={dpr}
        frameloop={overlayOpen ? 'never' : 'always'}
        camera={{ position: [0, 1.2, 22], fov: 60, near: 0.1, far: 60 }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
      >
        {!LIGHT_MODE && (
          <PerformanceMonitor
            onChange={({ factor }) => setDpr(Math.round((MIN_DPR + (MAX_DPR - MIN_DPR) * factor) * 4) / 4)}
          />
        )}
        <MuseumScene />
        <Effects />
        <DevPerf />
      </Canvas>
      {/* The hall's own interface is hidden (and unreachable) while the decision room is open. */}
      <div style={{ visibility: overlayOpen ? 'hidden' : 'visible' }}>
        <Subtitles
          text={awakening.active ? (awakening.line?.text ?? null) : (welcome.text ?? voice.subtitle)}
          color={awakening.line?.color}
          revealAll={welcome.revealAll}
          awaitInput={welcome.active}
        />
        <UkiGuide speaking={welcome.active || voice.speaking} paused={overlayOpen} onArrive={handleArrive} onPoke={handlePoke} />
        <OpeningAnnouncer />
        <WalkHint />
        <NextButton />
        <EnterButton />
        <SoundButton />
        <WakeButton />
        {awakening.active && awakening.panel && !overlayOpen && (
          <AwakePanel
            key={awakening.active}
            caseId={awakening.active}
            onBack={leaveAwake}
            onEnterRoom={() => setRoomOpen(true)}
            onEnterStory={setStoryOpen}
          />
        )}
      </div>
      {roomOpen && <DecisionRoom onExit={() => setRoomOpen(false)} />}
      {storyOpen && (
        <AnimalStory
          animalId={storyOpen}
          onExit={() => {
            setStoryOpen(null)
            leaveAwake() // "Back to the hall": the camera returns and walking works again
          }}
        />
      )}
    </>
  )
}
