import { REDUCED_MOTION } from '../../config/quality'
import { anySceneFiles } from './animalStories'

/** The files of one scene, loaded. `video` is null when the scene has none or videos are off. */
export type SceneAssets = {
  image: HTMLImageElement
  depth: HTMLImageElement | null
  video: HTMLVideoElement | null
}

type Connection = { saveData?: boolean; effectiveType?: string }

/** Videos are off for reduced motion, data saver, and slow connections (2g / 3g). */
export function canUseVideo(): boolean {
  if (REDUCED_MOTION || typeof navigator === 'undefined') return false
  const c = (navigator as Navigator & { connection?: Connection }).connection
  if (c?.saveData) return false
  return !(c?.effectiveType && ['slow-2g', '2g', '3g'].includes(c.effectiveType))
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`could not load ${url}`))
    img.src = url
  })
}

function makeVideo(url: string, poster: string | null): HTMLVideoElement {
  const v = document.createElement('video')
  v.muted = true
  v.defaultMuted = true
  v.loop = true
  v.playsInline = true
  v.preload = 'auto'
  v.setAttribute('muted', '')
  v.setAttribute('playsinline', '')
  if (poster) v.poster = poster // the first frame: what shows until the video plays
  v.src = url
  return v
}

/** Loaded scenes. Only the scenes on screen and the next ones are kept (see `keepOnly`). */
const cache = new Map<string, Promise<SceneAssets>>()
const videos = new Map<string, HTMLVideoElement>()

/** Loads a scene's image (and its depth map and video, when it has them). Loading twice is free. */
export function loadScene(id: string): Promise<SceneAssets> {
  const hit = cache.get(id)
  if (hit) return hit
  const files = anySceneFiles(id)
  let video: HTMLVideoElement | null = null
  if (files.video && canUseVideo()) {
    video = makeVideo(files.video, files.poster)
    videos.set(id, video)
  }
  // Under a video the picture is its poster (16:9, the video's first frame), not the 3:2 still:
  // the same framing, so nothing jumps when the video fades in. Without a video: the still.
  const picture = video && files.poster ? files.poster : files.image
  const job = Promise.all([loadImage(picture), files.depth ? loadImage(files.depth).catch(() => null) : null]).then(
    ([image, depth]) => ({ image, depth, video }),
  )
  // A failed load can be tried again later.
  job.catch(() => {
    cache.delete(id)
    videos.delete(id)
  })
  cache.set(id, job)
  return job
}

/** Forgets every scene except `ids`: stops and empties their videos so the browser can free them. */
export function keepOnly(ids: ReadonlySet<string>): void {
  for (const id of [...cache.keys()]) {
    if (ids.has(id)) continue
    cache.delete(id)
    const v = videos.get(id)
    if (v) {
      v.pause()
      v.removeAttribute('src')
      v.load()
      videos.delete(id)
    }
  }
}

/** Number of scenes held in memory (for checks). */
export const loadedSceneCount = () => cache.size
