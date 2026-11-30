import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { animalColor } from '../../content/animalColor'
import { getStory, STORY_UI } from '../../content/loadStories'
import { beatSeconds } from '../captionTiming'
import { LeopardLine } from '../LeopardLine'
import { animalStoryFor } from './animalStories'
import { DidYouKnowCard } from './DidYouKnowCard'
import { factForScene } from './didYouKnow'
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
 * A short linear story: scene 1, 2, 3 (each with its caption lines appearing word by word and a
 * Continue button; Skip jumps to the end), then a facts card over the blurred last scene.
 */
export function AnimalStory({ animalId, onExit }: Props) {
  const story = getStory(animalId)
  const last = (story?.scenes.length ?? 1) - 1
  const [index, setIndex] = useState(0)
  const [ending, setEnding] = useState(false)
  const name = loadAnimals().find((a) => a.id === animalId)?.name.en ?? ''

  const toFacts = useCallback(() => {
    setIndex(last)
    setEnding(true)
  }, [last])
  const next = useCallback(() => {
    if (index >= last) toFacts()
    else setIndex(index + 1)
  }, [index, last, toFacts])

  // Escape skips to the facts (the card handles Escape itself).
  useEffect(() => {
    if (ending) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toFacts()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ending, toFacts])

  if (!story) return null
  const scene = story.scenes[index]!
  const lines = ending ? null : scene.lines
  const fact = ending ? null : factForScene(scene.id)
  const captionDone = beatSeconds(scene.lines)

  return (
    <StoryScene story={animalStoryFor(animalId, index)} blurred={ending}>
      <div className="room-ui" style={{ '--animal': animalColor(animalId) } as CSSProperties}>
        {!ending && <LeopardLine lines={lines} speaker={name} />}

        {!ending && (
          <button
            key={scene.id}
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

        {fact && <DidYouKnowCard key={scene.id} fact={fact} delaySeconds={captionDone + 0.8} />}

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
