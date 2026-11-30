import { useEffect, useRef } from 'react'
import { loadAnimals } from '../../content/loadAnimals'
import { getStory, STORY_UI } from '../../content/loadStories'
import { hostOf } from './animalStories'

type Props = {
  animalId: string
  onBack: () => void
}

/**
 * The last card of an animal's story: its sourced facts (year and text), a link to each source
 * by its host name, the fund link if the animal has one, and "Back to the hall".
 * It sits over the last scene, which is blurred behind it.
 */
export function StoryFactsCard({ animalId, onBack }: Props) {
  const animal = loadAnimals().find((a) => a.id === animalId)
  const back = useRef<HTMLButtonElement>(null)

  // Keyboard visitors land on the button; Escape goes back to the hall.
  useEffect(() => {
    back.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  if (!animal) return null
  // The story's own sources, minus the one that is already the fund link below (no duplicate).
  const sceneSources = [...new Set((getStory(animalId)?.scenes ?? []).flatMap((s) => (s.source ? [s.source] : [])))].filter(
    (url) => url !== animal.fund?.url,
  )
  return (
    <section className="story-facts" role="dialog" aria-modal="true" aria-labelledby="story-facts-title">
      <h2 id="story-facts-title" className="story-facts__title">
        {animal.name.en}
      </h2>

      <ul className="story-facts__list">
        {animal.facts.map((fact) => (
          <li key={`${fact.year}-${fact.text.en}`}>
            <span className="story-facts__year">{fact.year}</span>
            <span className="story-facts__text">{fact.text.en}</span>
            <span className="story-facts__sources">
              {[fact.source, ...(fact.moreSources ?? [])].map((url) => (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                  {hostOf(url)}
                </a>
              ))}
            </span>
          </li>
        ))}
      </ul>

      {sceneSources.length > 0 && (
        <p className="story-facts__scene-sources">
          <span>{STORY_UI.sceneSource}</span>
          {sceneSources.map((url) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              {hostOf(url)}
            </a>
          ))}
        </p>
      )}

      {animal.fund && (
        <p className="story-facts__fund">
          <a href={animal.fund.url} target="_blank" rel="noopener noreferrer">
            {animal.fund.name.en}
          </a>
        </p>
      )}

      <button ref={back} type="button" className="room-button room-button--primary" onClick={onBack}>
        {STORY_UI.back}
      </button>
    </section>
  )
}
