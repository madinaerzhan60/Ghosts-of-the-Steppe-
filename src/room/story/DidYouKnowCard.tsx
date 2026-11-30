import { STORY_UI } from '../../content/loadStories'
import type { Fact } from '../../content/types'
import { hostOf } from './animalStories'

/**
 * A small card that slides in from the right once a scene's caption is done: one real fact from
 * animals.json, with its year and a link to its source (shown by host name).
 */
export function DidYouKnowCard({ fact, delaySeconds }: { fact: Fact; delaySeconds: number }) {
  return (
    <aside className="story-know" style={{ animationDelay: `${delaySeconds}s` }}>
      <p className="story-know__title">{STORY_UI.didYouKnow}</p>
      <p className="story-know__text">
        <span className="story-know__year">{fact.year}</span> {fact.text.en}
      </p>
      <a className="story-know__source" href={fact.source} target="_blank" rel="noopener noreferrer">
        {hostOf(fact.source)}
      </a>
    </aside>
  )
}
