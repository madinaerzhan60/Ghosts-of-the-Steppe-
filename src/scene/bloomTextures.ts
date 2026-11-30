import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace } from 'three'

/**
 * The small textures and the card shape of the floor bloom, drawn in code (no image files).
 * The cards are white; each instance is tinted by its own colour.
 */

const cache: Record<string, CanvasTexture> = {}

function make(key: string, draw: (ctx: CanvasRenderingContext2D, s: number) => void): CanvasTexture {
  if (cache[key]) return cache[key]
  const s = 128
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')!
  draw(ctx, s)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  cache[key] = t
  return t
}

/** A tuft of thin blades, bottom centre. */
export const getGrassTexture = () =>
  make('grass', (ctx, s) => {
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 9; i++) {
      const base = s * (0.3 + 0.4 * (i / 8))
      const lean = (i - 4) * 5 + ((i * 7) % 5) - 2
      const top = s * (0.08 + ((i * 13) % 5) * 0.05)
      ctx.beginPath()
      ctx.moveTo(base - 3, s)
      ctx.quadraticCurveTo(base + lean * 0.4, s * 0.55, base + lean, top)
      ctx.quadraticCurveTo(base + lean * 0.4 + 2, s * 0.55, base + 3, s)
      ctx.fill()
    }
  })

/** A stem with leaves (white) and a round five-petal flower head. */
export const getFlowerTexture = () =>
  make('flower', (ctx, s) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(s / 2, s)
    ctx.quadraticCurveTo(s / 2 + 6, s * 0.6, s / 2, s * 0.32)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      ctx.beginPath()
      ctx.ellipse(s / 2 + Math.cos(a) * 13, s * 0.26 + Math.sin(a) * 13, 11, 8, a, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 0.7
    ctx.beginPath()
    ctx.arc(s / 2, s * 0.26, 7, 0, Math.PI * 2)
    ctx.fill()
  })

let card: BufferGeometry | null = null

/** Two crossed vertical quads, 1 x 1, standing on y = 0: reads from any side, 8 triangles in all. */
export function getCardGeometry(): BufferGeometry {
  if (card) return card
  const p: number[] = []
  const uv: number[] = []
  for (const [ax, az] of [
    [1, 0],
    [0, 1],
  ]) {
    const x = ax! * 0.5
    const z = az! * 0.5
    p.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 0, -z, x, 1, z, -x, 1, -z)
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
  }
  card = new BufferGeometry()
  card.setAttribute('position', new Float32BufferAttribute(p, 3))
  card.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  card.computeVertexNormals()
  return card
}
