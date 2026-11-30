import { hasStory } from '../content/loadStories'

/** An animal story opens at `/?story=turan-tiger` (or saiga, caspian-seal) until the museum links to it. */
export function storyRouteAnimal(): string | null {
  const id = new URLSearchParams(window.location.search).get('story')
  return id && hasStory(id) ? id : null
}

/** The decision room opens at `/?room=snow-leopard` until the museum links to it. */
export function isRoomRoute(): boolean {
  return new URLSearchParams(window.location.search).get('room') === 'snow-leopard'
}
