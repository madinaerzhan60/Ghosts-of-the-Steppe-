import { useEffect, useRef, type CSSProperties } from 'react'
import { getStory } from '../content/loadStories'
import { getCaseAnimal } from './animalInfo'
import './awaken.css'

type Props = {
  caseId: string
  /** Back to the hall: the camera returns and walking works again. */
  onBack: () => void
  /** Opens the snow leopard's decision room. */
  onEnterRoom: () => void
  /** Opens the short illustrated story of the tiger, the saiga or the seal. */
  onEnterStory: (animalId: string) => void
}

/**
 * What the visitor can do once an animal has woken:
 *  snow leopard           – "Enter her story" (the decision room)
 *  Turan tiger            – "Hear his story"
 *  saiga, Caspian seal    – "Hear her story"
 * and always: back to the hall. (Each story ends with the animal's sourced facts.)
 */
export function AwakePanel({ caseId, onBack, onEnterRoom, onEnterStory }: Props) {
  const info = getCaseAnimal(caseId)
  const first = useRef<HTMLButtonElement>(null)

  // Keyboard visitors land on the first button; Escape goes back to the hall.
  useEffect(() => {
    first.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack, caseId])

  if (!info) return null
  const story = getStory(info.id)

  return (
    <section
      className="awake-panel"
      role="dialog"
      aria-labelledby="awake-title"
      style={{ '--animal': info.color } as CSSProperties}
    >
      <h2 id="awake-title" className="awake-panel__title">
        {info.name}
      </h2>

      <div className="awake-panel__buttons">
        {info.id === 'snow-leopard' && (
          <button ref={first} type="button" className="awake-button awake-button--primary" onClick={onEnterRoom}>
            Enter her story
          </button>
        )}
        {story && (
          <button
            ref={first}
            type="button"
            className="awake-button awake-button--primary"
            onClick={() => onEnterStory(info.id)}
          >
            Hear {story.pronoun} story
          </button>
        )}
        <button type="button" className="awake-button" onClick={onBack}>
          Back to the hall
        </button>
      </div>
    </section>
  )
}
