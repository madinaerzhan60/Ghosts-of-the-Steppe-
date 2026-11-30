import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { animalColor } from '../../content/animalColor'
import { getStory, INTERACTION_TEXT, STORY_UI } from '../../content/loadStories'
import { beatSeconds } from '../captionTiming'
import { LeopardLine } from '../LeopardLine'
import { animalStoryFor } from './animalStories'
import { UkiBuddy } from '../../guide/UkiBuddy'
import { DidYouKnowCard } from './DidYouKnowCard'
import { factForScene } from './didYouKnow'
import { interactionFor } from './interactions/interactionLogic'
import { StoryInteraction } from './interactions/StoryInteraction'
import { StoryFactsCard } from './StoryFactsCard'
import { StoryScene } from './StoryScene'
import { loadAnimals } from '../../content/loadAnimals'

type Props = {
  /** turan-tiger, saiga or caspian-seal. */
  animalId: string
  /** Back to the hall. */
  onExit: () => void
}

/**
 * A short linear story: scene 1, 2, 3 (each with its caption lines appearing word by word and ONE
 * Continue button; Skip jumps to the end), then a facts card over the blurred last scene.
 * Three scenes have a small interaction (see interactions/): the tiger's last memory, the saiga's
 * heartbeat and the seal's sea. It comes before the caption (tiger) or after it (saiga, seal) and can
 * be skipped. After the tiger's memory, his line about it opens the caption.
 */
export function AnimalStory({ animalId, onExit }: Props) {
  const story = getStory(animalId)
  const last = (story?.scenes.length ?? 1) - 1
  const [index, setIndex] = useState(0)
  const [ending, setEnding] = useState(false)
  const name = loadAnimals().find((a) => a.id === animalId)?.name.en ?? ''
  const scene = story?.scenes[index]
  const sceneId = scene?.id ?? ''
  // The scene whose interaction is finished (or skipped), and the scene whose caption has been read.
  const [finished, setFinished] = useState<string | null>(null)
  const [captionRead, setCaptionRead] = useState<string | null>(null)
  const inter = ending ? null : interactionFor(sceneId)
  // After the tiger's last memory the caption starts with his line about it.
  const outro = inter?.kind === 'memory' && finished === sceneId ? INTERACTION_TEXT.memory.outro : null
  const lines = outro ? [outro, ...(scene?.lines ?? [])] : (scene?.lines ?? [])
  const captionDone = beatSeconds(lines)


  const toFacts = useCallback(() => {
    setIndex(last)
    setEnding(true)
  }, [last])
  const next = useCallback(() => {
    if (index >= last) toFacts()
    else setIndex(index + 1)
  }, [index, last, toFacts])

  // After an interaction that follows its caption (the seal), the story goes straight on.
  const captionFirst = !!inter?.captionFirst
  const finish = () => {
    if (captionFirst) next()
    else setFinished(sceneId)
  }

  // Escape skips to the facts (the card handles Escape itself).
  useEffect(() => {
    if (ending) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toFacts()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ending, toFacts])

  // The interaction that follows its caption starts when the caption has been read.
  useEffect(() => {
    if (!captionFirst || !sceneId) return
    const id = window.setTimeout(() => setCaptionRead(sceneId), (captionDone + 0.6) * 1000)
    return () => window.clearTimeout(id)
  }, [captionFirst, sceneId, captionDone])

  if (!story || !scene) return null
  const interacting = !!inter && finished !== sceneId && (!inter.captionFirst || captionRead === sceneId)
  // Tiger and saiga: the caption waits for the interaction. Seal: the caption is first.
  const showCaption = !ending && (!inter || inter.captionFirst || finished === sceneId)
  // One Continue per scene, in the caption area. The seal goes on by itself after its interaction.
  const showContinue = showCaption && !inter?.captionFirst
  const fact = showCaption ? factForScene(scene.id) : null

  return (
    <StoryScene story={animalStoryFor(animalId, index)} blurred={ending}>
      <div className="room-ui" style={{ '--animal': animalColor(animalId) } as CSSProperties}>
        {interacting && inter && <StoryInteraction key={`interaction-${scene.id}`} kind={inter.kind} onComplete={finish} onSkip={finish} />}
        {inter?.kind === 'memory' && !ending && (
          <UkiBuddy at={window.innerWidth < 640 ? { x: 0.16, y: 0.24 } : { x: 0.12, y: 0.74 }} height={Math.min(150, window.innerHeight * 0.22)} happy={finished === sceneId} />
        )}

        {showCaption && <LeopardLine lines={lines} speaker={name} />}

        {showContinue && (
          <button
            key={`continue-${scene.id}`}
            type="button"
            className="room-button room-continue"
            // Appears once the last line has started; focus follows so keyboard visitors keep their place.
            style={{ animationDelay: `${captionDone + 0.4}s` }}
            onAnimationStart={(e) => e.currentTarget.focus({ preventScroll: true })}
            onClick={next}
          >
            {STORY_UI.continue}
          </button>
        )}

        {fact && <DidYouKnowCard key={`know-${scene.id}`} fact={fact} delaySeconds={captionDone + 0.8} />}

        {!ending && (
          <button type="button" className="story-skiplink" onClick={toFacts}>
            {STORY_UI.skip}
          </button>
        )}

        {ending && <StoryFactsCard animalId={animalId} onBack={onExit} />}
      </div>
    </StoryScene>
  )
}
