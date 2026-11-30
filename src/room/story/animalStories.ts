import { getStory } from '../../content/loadStories.ts' // with extension: the tests run it in Node
import { SCENE_IDS, sceneFiles, type SceneFiles, type Story } from './storyScenes.ts'
import type { Kind } from './particles.ts'

/**
 * The short linear stories of the tiger, the saiga and the seal: three scenes each, 1 -> 2 -> 3.
 * Pure, like storyScenes.ts for the leopard. The files live in public/story/<animal-id>/.
 */

/** Light ambient particles per animal (at most 60). */
export const ANIMAL_PARTICLES: Record<string, Kind> = {
  'turan-tiger': 'pollen', // drifting golden pollen
  saiga: 'dust', // warm dust
  'caspian-seal': 'snow', // soft snow
}
export const ANIMAL_MAX_PARTICLES = 60

/** Every scene id of every animal story (the ids are unique across all stories). */
export function animalSceneIds(animalId: string): string[] {
  return getStory(animalId)?.scenes.map((s) => s.id) ?? []
}

/** The files of an animal story scene (same layout as the leopard's, in the animal's own folder). */
export function animalSceneFiles(animalId: string, sceneId: string): SceneFiles {
  const dir = `/story/${animalId}/`
  return { image: `${dir}${sceneId}.webp`, video: `${dir}${sceneId}.mp4`, depth: null, poster: `${dir}${sceneId}-poster.webp` }
}

/** Scene `index` of an animal's story, with the next scene to preload. Out-of-range indexes are clamped. */
export function animalStoryFor(animalId: string, index: number): Story {
  const ids = animalSceneIds(animalId)
  const i = Math.min(ids.length - 1, Math.max(0, Math.floor(Number.isFinite(index) ? index : 0)))
  return {
    id: ids[i] ?? '',
    season: null,
    bad: false,
    next: i + 1 < ids.length ? [ids[i + 1]!] : [],
    particles: ANIMAL_PARTICLES[animalId] ?? null,
    maxParticles: ANIMAL_MAX_PARTICLES,
  }
}

/** Which animal a scene id belongs to (by the id being in its story), or null (a leopard scene, or unknown). */
const OWNERS = new Map<string, string>()
export function animalOfScene(sceneId: string): string | null {
  if (OWNERS.size === 0) {
    for (const id of ['turan-tiger', 'saiga', 'caspian-seal']) for (const s of animalSceneIds(id)) OWNERS.set(s, id)
  }
  return OWNERS.get(sceneId) ?? null
}

/** The finale scene, shown through the window at the end of the hall. */
export const FINALE_SCENE_ID = 'finale'
export const FINALE_SCENE_FILES: SceneFiles = {
  image: '/story/finale/finale.webp',
  video: '/story/finale/finale.mp4',
  depth: null,
  poster: '/story/finale/finale-poster.webp',
}
export const FINALE_STORY: Story = {
  id: FINALE_SCENE_ID,
  season: null,
  bad: false,
  next: [],
  particles: 'dust',
  maxParticles: 40,
}

/** The files of any story scene: a leopard scene, an animal's, or the finale. */
export function anySceneFiles(sceneId: string): SceneFiles {
  if (sceneId === FINALE_SCENE_ID) return FINALE_SCENE_FILES
  if (SCENE_IDS.includes(sceneId)) return sceneFiles(sceneId)
  const animal = animalOfScene(sceneId)
  return animal ? animalSceneFiles(animal, sceneId) : sceneFiles(sceneId)
}

/** "astanatimes.com" from a URL (for source links); the text itself if it is not a URL. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
