import { CanvasTexture, Color, RepeatWrapping, SRGBColorSpace } from 'three'
import { palette } from '../theme/palette'

let cached: CanvasTexture | null = null

const shade = (hex: string, k: number) => `#${new Color(hex).multiplyScalar(k).getHexString()}`

/**
 * One bay of the wainscot, drawn in code: a dark walnut board with a raised, bevelled panel and
 * faint vertical grain. Repeats along the wall (one bay = WAINSCOT_BAY metres). Shared by every wall.
 */
export function getWoodPanelTexture(): CanvasTexture {
  if (cached) return cached
  const w = 256
  const h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = palette.wood
  ctx.fillRect(0, 0, w, h)

  // Grain: thin lighter and darker streaks, deterministic.
  for (let i = 0; i < 90; i++) {
    const x = (i * 97) % w
    ctx.globalAlpha = 0.06 + ((i * 37) % 10) / 120
    ctx.fillStyle = i % 2 ? shade(palette.wood, 1.5) : shade(palette.wood, 0.7)
    ctx.fillRect(x, 0, 1 + (i % 3), h)
  }
  ctx.globalAlpha = 1

  // The raised panel: dark shadow lower-right, a light bevel upper-left.
  const m = 30
  ctx.lineWidth = 6
  ctx.strokeStyle = shade(palette.wood, 0.55)
  ctx.strokeRect(m + 3, m + 3, w - 2 * m, h - 2 * m)
  ctx.strokeStyle = shade(palette.wood, 1.55)
  ctx.strokeRect(m - 3, m - 3, w - 2 * m, h - 2 * m)
  ctx.fillStyle = shade(palette.wood, 1.12)
  ctx.fillRect(m, m, w - 2 * m, h - 2 * m)
  // The joint between two bays.
  ctx.fillStyle = shade(palette.wood, 0.5)
  ctx.fillRect(0, 0, 3, h)

  cached = new CanvasTexture(canvas)
  cached.colorSpace = SRGBColorSpace
  cached.wrapS = RepeatWrapping
  return cached
}
