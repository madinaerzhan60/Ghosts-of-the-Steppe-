import { DECISION_COUNT, epilogue, type Choice } from '../decisions.ts' // with extension: the tests run it in Node
import type { Phase } from '../roomFlow.ts'
import type { Kind } from './particles.ts'

/**
 * Which illustrated scene the snow leopard story shows. Pure: a phase and the visitor's
 * choices in, an image id out. The files live in public/story/leopard.
 *
 *   prologue            01-prologue
 *   title / choosing    0X-<season>            (X = 2..5)
 *   reacting            0X-<season>-a or -b    (A = the harmful choice, B = the protective one)
 *   epilogue and after  06-end-bright / -middle / -faded   (same rule as the epilogue text)
 */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS)[number]

export const STORY_DIR = '/story/leopard/'

/** The camera trap's photo (autumn, choice B): a print dropped onto the scene, and a small extra on the postcard. */
export const TRAP_PHOTO = `${STORY_DIR}04-autumn-b-trap.webp`

/** Scenes that have a looping video next to the image. */
const WITH_VIDEO = new Set([
  '01-prologue', '02-spring', '03-summer', '04-autumn', '05-winter',
  '06-end-bright', '06-end-middle', '06-end-faded',
])
/** Scenes that have a `<id>-depth.png` depth map (white = near). None yet: add the file, then the id here. */
const WITH_DEPTH = new Set<string>()

const seasonBase = (n: number) => `0${n + 2}-${SEASONS[n]}`
const END = { bright: '06-end-bright', middle: '06-end-middle', faded: '06-end-faded' } as const

/** Every scene id the story can show. */
export const SCENE_IDS: readonly string[] = [
  '01-prologue',
  ...SEASONS.flatMap((_, n) => [seasonBase(n), `${seasonBase(n)}-a`, `${seasonBase(n)}-b`]),
  ...Object.values(END),
]

/**
 * The files of a scene. `poster` is the first frame of the video, 16:9: it is the picture under the video
 * and the video's own `poster`, so nothing jumps when the video fades in (null = no video).
 */
export type SceneFiles = { image: string; video: string | null; depth: string | null; poster: string | null }

/** The files of a scene. `video` and `depth` are null when the scene has none. */
export function sceneFiles(id: string): SceneFiles {
  return {
    image: `${STORY_DIR}${id}.webp`,
    video: WITH_VIDEO.has(id) ? `${STORY_DIR}${id}.mp4` : null,
    depth: WITH_DEPTH.has(id) ? `${STORY_DIR}${id}-depth.png` : null,
    poster: WITH_VIDEO.has(id) ? `${STORY_DIR}${id}-poster.webp` : null,
  }
}

export type Story = {
  /** The scene on screen. */
  id: string
  /** Which season's ambient particles to draw (null = none). */
  season: Season | null
  /** A harmful (A) choice scene: a slightly darker, colder look. */
  bad: boolean
  /** Scenes that may come next (to preload). */
  next: string[]
  /** Particles to draw instead of the season's (the animal stories). */
  particles?: Kind | null
  /** Most particles on screen (default 80). */
  maxParticles?: number
}

const clampSeason = (n: number) => Math.min(DECISION_COUNT - 1, Math.max(0, n))

export function storyFor(phase: Phase, choices: readonly Choice[]): Story {
  switch (phase) {
    case 'prologue':
      return { id: '01-prologue', season: null, bad: false, next: [seasonBase(0)] }
    case 'title':
    case 'choosing': {
      const n = clampSeason(choices.length)
      return { id: seasonBase(n), season: SEASONS[n]!, bad: false, next: [`${seasonBase(n)}-a`, `${seasonBase(n)}-b`] }
    }
    case 'reacting': {
      const n = clampSeason(choices.length - 1)
      const harmful = choices[n] === 'A'
      const next = n < DECISION_COUNT - 1 ? seasonBase(n + 1) : END[epilogue(choices)]
      return { id: `${seasonBase(n)}-${harmful ? 'a' : 'b'}`, season: SEASONS[n]!, bad: harmful, next: [next] }
    }
    case 'epilogue':
    case 'bridge':
    case 'ending':
      return { id: END[epilogue(choices)], season: null, bad: false, next: [] }
  }
}
