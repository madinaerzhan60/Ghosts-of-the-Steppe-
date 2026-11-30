import { REDUCED_MOTION } from '../config/quality'
import { blockingAssets, LOAD_DEADLINE_MS, remainingVideoUrls, videoPreloadAllowed, type Asset, type Connection } from './preloadPlan'
import { runPreload, type PreloadResult } from './runPreload'

/**
 * The browser side of the loading screen: warms the HTTP cache (and the font set) so the opening and
 * the stories find their files ready. Nothing here changes what the app draws.
 */

const connection = (): Connection =>
  typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { connection?: Connection }).connection

export const videosAllowed = (): boolean => videoPreloadAllowed(connection(), REDUCED_MOTION)

function loadImage(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(url))
    img.src = url
  })
}

async function fetchAll(url: string, priority?: 'low'): Promise<void> {
  const res = await fetch(url, priority ? ({ priority } as RequestInit) : undefined)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  await res.arrayBuffer()
}

function loadAsset(asset: Asset): Promise<unknown> {
  switch (asset.kind) {
    case 'font':
      return document.fonts.load(asset.url)
    case 'image':
      return loadImage(asset.url)
    default:
      return fetchAll(asset.url)
  }
}

/** Loads what the opening needs. Resolves when everything is there, or after 15 s anyway. */
export function preloadForOpening(onProgress: (percent: number) => void): Promise<PreloadResult> {
  return runPreload(blockingAssets(videosAllowed()), loadAsset, onProgress, LOAD_DEADLINE_MS)
}

let backgroundStarted = false

/** After the opening has started: the other videos, one at a time, at the lowest priority. */
export function preloadRemainingVideos(): void {
  if (backgroundStarted || !videosAllowed()) return
  backgroundStarted = true
  const queue = remainingVideoUrls()
  const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 400))
  void (async () => {
    for (const url of queue) {
      try {
        await fetchAll(url, 'low')
      } catch {
        /* the story loads it itself when it needs it */
      }
      await pause()
    }
  })()
}
