import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { FINALE } from '../content/script'
import { STORY_UI } from '../content/loadStories'
import { Postcard } from '../postcard/Postcard'
import { palette } from '../theme/palette'
import { beatSeconds } from '../room/captionTiming'
import { LeopardLine } from '../room/LeopardLine'
import { FINALE_STORY } from '../room/story/animalStories'
import { StoryScene } from '../room/story/StoryScene'
import './finale.css'

type Props = {
  /** Back to the hall (the lanterns stay lit). */
  onExit: () => void
}

/**
 * The finale: the story scene seen through the window, with its three caption lines one after
 * another and a Continue button (Skip jumps ahead), then the postcard over the blurred scene.
 */
export function FinaleRoom({ onExit }: Props) {
  const [ending, setEnding] = useState(false)
  const toCard = useCallback(() => setEnding(true), [])

  // Escape skips to the card (the card handles Escape itself).
  useEffect(() => {
    if (ending) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toCard()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ending, toCard])

  const lines = ending ? null : FINALE.captions

  return (
    <StoryScene story={FINALE_STORY} blurred={ending}>
      <div className="room-ui" style={{ '--animal': palette.ghost } as CSSProperties}>
        {!ending && <LeopardLine lines={lines} speaker="Üki" tone="guide" />}

        {!ending && (
          <button
            type="button"
            className="room-button room-continue"
            style={{ animationDelay: `${beatSeconds(FINALE.captions) + 0.4}s` }}
            onAnimationStart={(e) => e.currentTarget.focus({ preventScroll: true })}
            onClick={toCard}
          >
            {STORY_UI.continue}
          </button>
        )}

        {!ending && (
          <button type="button" className="story-skiplink" onClick={toCard}>
            {STORY_UI.skip}
          </button>
        )}

        {ending && <Postcard onAgain={onExit} />}
      </div>
    </StoryScene>
  )
}
