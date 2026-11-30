import { INTERACTION_TEXT, STORY_UI } from '../../../content/loadStories'
import { REDUCED_MOTION } from '../../../config/quality'
import { HeartbeatInteraction } from './HeartbeatInteraction'
import type { InteractionKind } from './interactionLogic'
import { MemoryInteraction } from './MemoryInteraction'
import { SeaInteraction } from './SeaInteraction'
import './interactions.css'

type Props = {
  kind: InteractionKind
  /** The interaction is done: the story goes on. */
  onComplete: () => void
  /** "Skip this step": same result as completing it. */
  onSkip: () => void
}

/**
 * The small interaction of a story scene, on top of the picture: a hint, the interaction itself,
 * and "Skip this step". With reduced motion it is one button: a single click completes it.
 */
export function StoryInteraction({ kind, onComplete, onSkip }: Props) {
  const text = INTERACTION_TEXT[kind]
  return (
    <div className={`story-interaction story-interaction--${kind}`}>
      <div className="story-interaction__dock">
        <p className="story-interaction__hint">{REDUCED_MOTION ? text.title : text.hint}</p>
        {REDUCED_MOTION ? (
          <button type="button" className="room-button story-interaction__action" onClick={onComplete}>
            {text.reduced}
          </button>
        ) : kind === 'memory' ? (
          <MemoryInteraction onComplete={onComplete} />
        ) : kind === 'heartbeat' ? (
          <HeartbeatInteraction onComplete={onComplete} />
        ) : (
          <SeaInteraction onComplete={onComplete} />
        )}
        <button type="button" className="story-interaction__skip" onClick={onSkip}>
          {STORY_UI.skipStep}
        </button>
      </div>
    </div>
  )
}
