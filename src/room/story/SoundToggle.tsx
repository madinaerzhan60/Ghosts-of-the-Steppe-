import { useSyncExternalStore } from 'react'
import { STORY_UI } from '../../content/loadStories'
import { isAmbientOn, setAmbientOn, subscribeAmbient } from './ambientSound'

/** A small sound switch in the corner. Off by default; the story is fully readable without sound. */
export function SoundToggle() {
  const on = useSyncExternalStore(subscribeAmbient, isAmbientOn, () => false)
  return (
    <button
      type="button"
      className={on ? 'story-sound is-on' : 'story-sound'}
      aria-pressed={on}
      onClick={() => setAmbientOn(!on)}
    >
      <span className="story-sound__icon" aria-hidden="true">
        {on ? '♪' : '·'}
      </span>
      {on ? STORY_UI.soundOn : STORY_UI.soundOff}
    </button>
  )
}
