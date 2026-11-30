import { useEffect, useMemo, useRef } from 'react'
import { loadAnimals } from '../content/loadAnimals'
import { FINALE } from '../content/script'
import { hostOf } from '../room/story/animalStories'
import { saveCard } from './cardImage'
import { cardModel } from './cardModel'
import { fundActions } from './finaleActions'

type Props = {
  /** "Walk the hall again". */
  onAgain: () => void
}

/**
 * The last card: a link to each animal's fund (only the animals that have one), a button to
 * save the "I remembered" card as a PNG, and a way back into the hall.
 */
export function FinaleCard({ onAgain }: Props) {
  const animals = useMemo(() => loadAnimals(), [])
  const actions = useMemo(() => fundActions(animals), [animals])
  const model = useMemo(() => cardModel(animals, { title: FINALE.cardTitle, game: FINALE.cardGame }), [animals])
  const save = useRef<HTMLButtonElement>(null)

  // Keyboard visitors land on the first button; Escape goes back to the hall.
  useEffect(() => {
    save.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onAgain()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onAgain])

  return (
    <section className="story-facts finale-card" role="dialog" aria-modal="true" aria-labelledby="finale-title">
      <h2 id="finale-title" className="story-facts__title">
        {model.title}
      </h2>

      {actions.length > 0 && (
        <>
          <p className="finale-card__label">{FINALE.actionsTitle}</p>
          <ul className="finale-card__actions">
            {actions.map((a) => (
              <li key={a.animalId} style={{ borderLeftColor: a.color }}>
                <span className="finale-card__animal">{a.animalName}</span>
                <a href={a.url} target="_blank" rel="noopener noreferrer">
                  {a.label}
                </a>
                <span className="finale-card__host">{hostOf(a.url)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="finale-card__buttons">
        <button
          ref={save}
          type="button"
          className="room-button room-button--primary"
          onClick={() => void saveCard(model)}
        >
          {FINALE.save}
        </button>
        <button type="button" className="room-button" onClick={onAgain}>
          {FINALE.again}
        </button>
      </div>
    </section>
  )
}
