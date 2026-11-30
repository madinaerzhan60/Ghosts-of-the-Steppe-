import { CanvasTexture, LinearMipmapLinearFilter, MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace, type Texture, type Wrapping } from 'three'

/**
 * The hall's pictures (public/hall/ and the story stills hung as paintings), loaded once and shared.
 * Every texture is at most MAX_TEXTURE px on its longer side: bigger files are drawn down on a canvas
 * first, so the GPU never holds more than it needs (60 FPS budget).
 */
export const MAX_TEXTURE = 1024

export const HALL = {
  /** Seamless. Its left/right and top/bottom edges do not match (visible seams), so it is mirror-repeated. */
  wallpaper: '/hall/wallpaper.webp',
  /** Seamless parquet: its edges match closely enough for a plain repeat. */
  floor: '/hall/floor.webp',
  runner: '/hall/runner.webp',
  ghost: {
    'turan-tiger': '/hall/ghost-tiger.webp',
    'snow-leopard': '/hall/ghost-leopard.webp',
    saiga: '/hall/ghost-saiga.webp',
    'caspian-seal': '/hall/ghost-seal.webp',
  } as Record<string, string>,
} as const

/** How each tiled texture wraps. Mirror-repeat hides the seams of a tile whose edges do not match. */
export const WRAP: Record<string, Wrapping> = {
  [HALL.wallpaper]: MirroredRepeatWrapping,
  [HALL.floor]: RepeatWrapping,
}

/** Width and height that fit inside `max` on the longer side, keeping the aspect (never scaled up). */
export function fitInside(width: number, height: number, max: number = MAX_TEXTURE): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 1, height: 1 }
  const k = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) }
}

type Entry = { texture: CanvasTexture; aspect: number; ready: boolean }
const cache = new Map<string, Entry>()
const listeners = new Set<() => void>()

/** Re-render hooks when a texture has arrived (see useHallTexture). */
export function onHallTexture(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The texture for `url`. It is returned at once (an empty 1 x 1 canvas) and filled in when the file
 * has loaded, so nothing waits on it; `aspect` is the picture's width / height once known.
 */
export function hallTexture(url: string): Entry {
  const hit = cache.get(url)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  texture.minFilter = LinearMipmapLinearFilter
  const wrap = WRAP[url]
  if (wrap !== undefined) texture.wrapS = texture.wrapT = wrap
  const entry: Entry = { texture, aspect: 1, ready: false }
  cache.set(url, entry)

  const img = new Image()
  img.decoding = 'async'
  img.onload = () => {
    const size = fitInside(img.naturalWidth, img.naturalHeight)
    canvas.width = size.width
    canvas.height = size.height
    canvas.getContext('2d')?.drawImage(img, 0, 0, size.width, size.height)
    entry.aspect = size.width / size.height
    entry.ready = true
    texture.needsUpdate = true
    listeners.forEach((l) => l())
  }
  img.onerror = () => undefined // a missing picture leaves the plain material colour
  img.src = url
  return entry
}

/** Sets how many times a tiled texture repeats over a surface (shares the texture: clone per surface). */
export function tiled(url: string, repeatX: number, repeatY: number): Texture {
  const t = hallTexture(url).texture.clone()
  t.repeat.set(repeatX, repeatY)
  // A clone shares the image; it must be told when that image arrives.
  if (!hallTexture(url).ready) {
    const off = onHallTexture(() => {
      if (hallTexture(url).ready) {
        t.needsUpdate = true
        off()
      }
    })
  } else t.needsUpdate = true
  return t
}

/** Starts fetching every hall picture (the hall is reached long after the page loads). */
export function preloadHallTextures(extra: readonly string[] = []): void {
  if (typeof document === 'undefined') return
  for (const url of [HALL.wallpaper, HALL.floor, HALL.runner, ...Object.values(HALL.ghost), ...extra]) hallTexture(url)
}
