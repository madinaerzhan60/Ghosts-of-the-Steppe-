import { animalSceneFiles, animalSceneIds, FINALE_SCENE_FILES } from '../room/story/animalStories.ts' // with extension: the tests run it in Node
import { SCENE_IDS, sceneFiles, TRAP_PHOTO } from '../room/story/storyScenes.ts'

/**
 * What the loading screen waits for, and what is fetched quietly afterwards. Pure: lists and rules
 * only (the fetching is in preloader.ts), so the tests can check them in Node.
 */

export type AssetKind = 'font' | 'image' | 'model' | 'video'
export type Asset = { kind: AssetKind; url: string; /** How much of the bar this asset is worth. */ weight: number }

export const WEIGHT: Record<AssetKind, number> = { font: 1, image: 1, model: 3, video: 4 }

/** The first scene of every story: its video loads behind the loading screen. */
export const FIRST_VIDEO_SCENES = ['01-prologue', '11-tiger-home', '21-saiga-home', '31-seal-home', 'finale'] as const

export const MODEL_URLS = ['/models/tiger.glb', '/models/snow-leopard.glb', '/models/seal.glb', '/models/saiga.glb'] as const
/** Fonts of the opening (see src/opening/fonts.ts): fetched by name, not by URL. */
export const FONT_FACES = ['96px Forum', '48px "PT Mono"', '16px "Golos Text"'] as const

/** After this long the opening starts anyway, ms. */
export const LOAD_DEADLINE_MS = 15_000

type SceneFile = { id: string; image: string; video: string | null; poster: string | null }

/** Every story scene: the leopard's (with its -a / -b variants), the three animals', and the finale. */
export function allScenes(): SceneFile[] {
  const leopard = SCENE_IDS.map((id) => ({ id, ...sceneFiles(id) }))
  const animals = ['turan-tiger', 'saiga', 'caspian-seal'].flatMap((animalId) =>
    animalSceneIds(animalId).map((id) => ({ id, ...animalSceneFiles(animalId, id) })),
  )
  return [...leopard, ...animals, { id: 'finale', ...FINALE_SCENE_FILES }]
}

/** The pictures: every still, the poster (first video frame) of every scene that has a video, and the camera trap's photo. */
export const storyImageUrls = (): string[] => [...allScenes().flatMap((s) => (s.poster ? [s.image, s.poster] : [s.image])), TRAP_PHOTO]

export function firstVideoUrls(): string[] {
  const scenes = allScenes()
  return FIRST_VIDEO_SCENES.flatMap((id) => {
    const video = scenes.find((s) => s.id === id)?.video
    return video ? [video] : []
  })
}

/** Videos for the quiet background pass: all the others, in story order. */
export function remainingVideoUrls(): string[] {
  const first = new Set(firstVideoUrls())
  return allScenes().flatMap((s) => (s.video && !first.has(s.video) ? [s.video] : []))
}

export type Connection = { saveData?: boolean; effectiveType?: string } | undefined

/** Videos are never preloaded on data saver or a slow (2g / 3g) connection, or when videos are off for reduced motion. */
export function videoPreloadAllowed(connection: Connection, reducedMotion = false): boolean {
  if (reducedMotion) return false
  if (connection?.saveData) return false
  return !(connection?.effectiveType && ['slow-2g', '2g', '3g'].includes(connection.effectiveType))
}

/** What the loading screen waits for. Fonts and models first, then the pictures, then the first videos. */
export function blockingAssets(withVideo: boolean): Asset[] {
  const asset = (kind: AssetKind, url: string): Asset => ({ kind, url, weight: WEIGHT[kind] })
  return [
    ...FONT_FACES.map((f) => asset('font', f)),
    ...MODEL_URLS.map((u) => asset('model', u)),
    ...storyImageUrls().map((u) => asset('image', u)),
    ...(withVideo ? firstVideoUrls().map((u) => asset('video', u)) : []),
  ]
}

/** 0..100, whole percent, never decreasing in `done`, never above 100. */
export function percent(done: number, total: number): number {
  if (!(total > 0) || !Number.isFinite(done)) return 0
  return Math.min(100, Math.max(0, Math.floor((done / total) * 100)))
}
