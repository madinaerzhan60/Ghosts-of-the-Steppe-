import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import { enableSound } from './audio/ambience'
import { setCaseSoundsPaused } from './audio/caseAmbience'
import { LIGHT_MODE } from './config/quality'
import { caseIntroLine, FINALE, HALL_LINES, POKE_LINES, type ScriptLine } from './content/script'
import { DevPerf } from './dev/DevPerf'
import { SPOT, type GuideSpot } from './guide/guideSpots'
import { IdleNudge } from './guide/IdleNudge'
import { UkiGuide } from './guide/UkiGuide'
import { pickLine } from './guide/pokeLines'
import { useGuideVoice } from './guide/useGuideVoice'
import { useWelcomeDialogue } from './guide/useWelcomeDialogue'
import { FinaleButton } from './finale/FinaleButton'
import { FinaleRoom } from './finale/FinaleRoom'
import { CaseActions } from './lantern/CaseActions'
import { NamePrompt } from './name/NamePrompt'
import { fillName, getVisitorName } from './name/visitorName'
import { finaleUnlocked } from './lantern/lanternStore'
import { ProgressHud } from './lantern/ProgressHud'
import { useFinaleUnlocked } from './lantern/useLantern'
import { advanceStage, getStage, useStage } from './opening/openingStore'
import { OPENING_PAGES, WALK_STOPS } from './scene/cameraPath'
import { Effects } from './scene/Effects'
import { CASES } from './scene/layout'
import { MuseumScene } from './scene/MuseumScene'
import { EnterButton } from './ui/EnterButton'
import { NextButton } from './ui/NextButton'
import { HallHint } from './ui/HallHint'
import { WalkHint } from './ui/WalkHint'
import { OpeningAnnouncer } from './ui/OpeningAnnouncer'
import { SoundButton } from './ui/SoundButton'
import { Subtitles } from './ui/Subtitles'
import { DecisionRoom } from './room/DecisionRoom'
import { AnimalStory } from './room/story/AnimalStory'
import { attachWalkInput, setWalkLocked, setWalkStops, walkTo } from './walk/walkInput'

/** Device pixel ratio is capped here (Retina screens would otherwise render 4x the pixels). */
const MAX_DPR = 1.5
const MIN_DPR = 1

setWalkStops(WALK_STOPS)

/** "Come, {name}." with a name, "Come." without. */
const comeText = () => {
  const name = getVisitorName()
  return name ? fillName(HALL_LINES.comeNamed, name) : HALL_LINES.come
}

/** "You remembered all of them. Come, {name}." with a name, "... Come." without. */
const unlockText = () => {
  const name = getVisitorName()
  return name ? fillName(FINALE.unlockNamed, name) : FINALE.unlock
}

export default function App() {
  // Adaptive resolution: start at 1.5x, drop toward 1x if the frame rate sags.
  const [dpr, setDpr] = useState(LIGHT_MODE ? 1 : MAX_DPR)
  const voice = useGuideVoice()
  const welcome = useWelcomeDialogue()
  const { speak } = voice
  const greeted = useRef(new Set<GuideSpot>())
  /** The snow leopard's decision room, opened from her lit case. */
  const [roomOpen, setRoomOpen] = useState(false)
  /** The tiger's, saiga's or seal's short story (an animal id), opened from its lit case. */
  const [storyOpen, setStoryOpen] = useState<string | null>(null)
  /** The finale: the window's story scene and the last card. */
  const [finaleOpen, setFinaleOpen] = useState(false)
  const overlayOpen = roomOpen || storyOpen !== null || finaleOpen
  const unlocked = useFinaleUnlocked()

  // While a story is open the visitor cannot walk.
  useEffect(() => {
    setWalkLocked(overlayOpen)
    setCaseSoundsPaused(overlayOpen) // the cases' soft sounds fade out under a story
  }, [overlayOpen])

  // The last lantern is lit: Üki calls the visitor to the window (after a moment, so the light is seen first).
  const overlayRef = useRef(overlayOpen)
  useEffect(() => {
    overlayRef.current = overlayOpen
  }, [overlayOpen])
  useEffect(() => {
    if (!unlocked) return
    const id = window.setTimeout(() => {
      if (!overlayRef.current) speak({ text: unlockText() })
    }, 2200)
    return () => window.clearTimeout(id)
  }, [unlocked, speak])

  // On the first arrival in the hall Üki says, once, how to walk (the small hint below shows it too).
  const stage = useStage()
  const saidWalk = useRef(false)
  useEffect(() => {
    if (stage !== 'hall') return
    const id = window.setTimeout(() => {
      if (saidWalk.current || overlayRef.current) return
      saidWalk.current = true
      speak({ text: HALL_LINES.walk })
    }, 1500)
    return () => window.clearTimeout(id)
  }, [stage, speak])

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

  // Üki's arrivals drive the welcome; in the hall he introduces each case once, then the window.
  const handleArrive = useCallback(
    (spot: GuideSpot) => {
      if (greeted.current.has(spot)) return
      greeted.current.add(spot)
      if (spot === SPOT.welcome) advanceStage('speak') // gathered in front of the visitor
      else if (spot === SPOT.door) advanceStage('open')
      else if (spot === SPOT.inside) return
      else if (spot >= CASES.length) speak(finaleUnlocked() ? { text: unlockText() } : 'end')
      else {
        const intro = caseIntroLine(CASES[spot]!.animal)
        // At the first case Üki leads the way: "Come, {name}." (or just "Come.") before he speaks of it.
        if (intro) speak(spot === 0 ? { ...intro, text: `${comeText()} ${intro.text}` } : intro)
      }
    },
    [speak],
  )

  // Clicking Üki in the hall: a short random line (never the same one twice in a row).
  const lastPoke = useRef<ScriptLine | null>(null)
  const handlePoke = useCallback(() => {
    if (getStage() !== 'hall' || welcome.active || overlayOpen) return
    lastPoke.current = pickLine(POKE_LINES, lastPoke.current)
    speak(lastPoke.current)
  }, [speak, welcome.active, overlayOpen])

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
          text={welcome.text ?? voice.subtitle}
          revealAll={welcome.revealAll}
          awaitInput={welcome.active}
          storybook={welcome.active}
        />
        <IdleNudge
          maySpeak={stage === 'hall' && !overlayOpen && !welcome.active && !voice.speaking}
          onNudge={() => speak({ text: HALL_LINES.idle })}
        />
        <UkiGuide speaking={welcome.active || voice.speaking} paused={overlayOpen} onArrive={handleArrive} onPoke={handlePoke} />
        <OpeningAnnouncer />
        <WalkHint />
        <HallHint />
        <NamePrompt />
        <NextButton />
        <EnterButton />
        <SoundButton />
        <ProgressHud />
        <CaseActions onHear={(animalId) => (animalId === 'snow-leopard' ? setRoomOpen(true) : setStoryOpen(animalId))} />
        <FinaleButton onOpen={() => setFinaleOpen(true)} />
      </div>
      {roomOpen && <DecisionRoom onExit={() => setRoomOpen(false)} />}
      {storyOpen && <AnimalStory animalId={storyOpen} onExit={() => setStoryOpen(null)} />}
      {finaleOpen && (
        <FinaleRoom
          onExit={() => {
            setFinaleOpen(false)
            walkTo(OPENING_PAGES) // "Walk the hall again": back to the start of the hall, the lanterns stay lit
          }}
        />
      )}
    </>
  )
}
