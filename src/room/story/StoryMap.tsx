import type { CSSProperties } from 'react'
import { OUTLINE_PATH, PLACES, project, VIEW } from './kazakhstanMap'

/**
 * A small hand-drawn style map of Kazakhstan in the corner, with a glowing dot where the animal
 * lives. Shown on the first scene of each animal's story. The label says the same in words.
 */
export function StoryMap({ animalId, color }: { animalId: string; color: string }) {
  const place = PLACES[animalId]
  if (!place) return null
  const { x, y } = project(place.lon, place.lat)
  return (
    <figure className="story-map" style={{ '--glow': color } as CSSProperties}>
      <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} role="img" aria-label={`Map of Kazakhstan: ${place.label}`}>
        {/* Two slightly different strokes, like a pencil going over the line twice. */}
        <path className="story-map__land" d={OUTLINE_PATH} />
        <path className="story-map__pencil" d={OUTLINE_PATH} transform="translate(0.9 -0.7) rotate(0.5 100 56)" />
        <circle className="story-map__halo" cx={x} cy={y} r="11" />
        <circle className="story-map__dot" cx={x} cy={y} r="3.4" />
      </svg>
      <figcaption>{place.label}</figcaption>
    </figure>
  )
}
