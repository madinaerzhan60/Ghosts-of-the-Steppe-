import { palette } from '../theme/palette'
import { CARD_SIZE, spiritSlots, type CardModel } from './cardModel'

/** Wraps `text` into lines no wider than `maxWidth`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/** A small lantern: handle, caps and a glass body in the animal's color. */
function lantern(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 150)
  glow.addColorStop(0, `${color}cc`)
  glow.addColorStop(0.45, `${color}44`)
  glow.addColorStop(1, `${color}00`)
  ctx.fillStyle = glow
  ctx.fillRect(x - 150, y - 150, 300, 300)

  ctx.strokeStyle = palette.stone
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(x, y - 66, 24, Math.PI, 0)
  ctx.stroke()

  ctx.fillStyle = palette.bronze
  ctx.fillRect(x - 36, y - 60, 72, 14)
  ctx.fillRect(x - 36, y + 46, 72, 14)

  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x - 28, y - 46, 56, 92, 14)
  ctx.fill()
  ctx.fillStyle = palette.lamp
  ctx.globalAlpha = 0.55
  ctx.beginPath()
  ctx.ellipse(x, y, 10, 26, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

/** Draws the "I remembered ..." card onto a canvas of CARD_SIZE. Fonts must be loaded already. */
export function drawCard(ctx: CanvasRenderingContext2D, model: CardModel): void {
  const { width: W, height: H } = CARD_SIZE

  // Blue hour sky: deep indigo, violet, teal at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, palette.skyTop)
  sky.addColorStop(0.55, palette.skyMid)
  sky.addColorStop(1, palette.skyHorizon)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  // Two ridges of mountains along the bottom.
  const ridge = (color: string, base: number, peaks: number[]) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, H)
    peaks.forEach((p, i) => ctx.lineTo((i / (peaks.length - 1)) * W, base - p))
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fill()
  }
  ridge(palette.ridgeFar, H - 150, [60, 190, 90, 230, 110, 170, 70])
  ridge(palette.ridgeNear, H - 60, [40, 110, 50, 140, 60, 100, 30])

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // The title, in as many lines as it needs.
  ctx.fillStyle = palette.lamp
  ctx.font = '84px Forum, Georgia, serif'
  const titleLines = wrap(ctx, model.title, W - 200)
  titleLines.forEach((line, i) => ctx.fillText(line, W / 2, 230 + i * 100))

  // One lantern per spirit, each in the animal's own color.
  const y = 640
  const xs = spiritSlots(model.spirits.length)
  model.spirits.forEach((s, i) => {
    const x = xs[i]!
    lantern(ctx, x, y, s.color)
    ctx.fillStyle = s.color
    ctx.font = '38px Forum, Georgia, serif'
    ctx.fillText(s.name, x, y + 150)
  })

  // The game's name.
  ctx.fillStyle = palette.moon
  ctx.font = '60px Forum, Georgia, serif'
  ctx.fillText(model.game, W / 2, 1010)
}

/** Draws the card and downloads it as a PNG. */
export async function saveCard(model: CardModel, fileName = 'ghosts-of-the-steppe-card.png'): Promise<void> {
  try {
    await Promise.all([document.fonts.load('84px Forum'), document.fonts.load('24px "PT Mono"')])
  } catch {
    // Draw with the fallback fonts rather than not at all.
  }
  const canvas = document.createElement('canvas')
  canvas.width = CARD_SIZE.width
  canvas.height = CARD_SIZE.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  drawCard(ctx, model)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
