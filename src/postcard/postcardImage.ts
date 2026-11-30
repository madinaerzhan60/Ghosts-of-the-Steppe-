// Draws the postcard onto a canvas and saves it as one 1080 x 1920 PNG: the front on top, the
// back below. The same data and the same paths as the card on screen. The drawing needs its
// pictures and fonts handed in (see `browserDeps`), so the tests can run it with fakes in Node.

import { seededRandom } from '../utils/random.ts'
import { PAW_BOX, PAW_PATH } from './pawPrint.ts'
import { postcard } from './postcardColors.ts'
import { CARD_SIDE, PNG_SIZE, postcardFileName, type PostcardData, type StampId } from './postcardModel.ts'
import { palette } from '../theme/palette.ts'
import script from '../content/script.en.json' with { type: 'json' }
import { drawWaxSeal } from './waxSealCanvas.ts'

export const FINALE_IMAGE = '/story/finale/finale.webp'

/** Where the two sides sit in the saved picture. */
export const FRONT_RECT = { x: 40, y: 230, ...CARD_SIDE } as const
export const BACK_RECT = { x: 40, y: 1010, ...CARD_SIDE } as const
/** The game's name above the front. */
export const HEADLINE_Y = 150

const HAND = 'Caveat, "Segoe Script", "Bradley Hand", cursive'
const SERIF = 'Forum, Georgia, serif'
const MONO = '"PT Mono", ui-monospace, monospace'

type Rect = { x: number; y: number; width: number; height: number }

type CanvasLike = {
  width: number
  height: number
  getContext(type: '2d'): CanvasRenderingContext2D | null
  toBlob?(callback: (blob: Blob | null) => void, type?: string): void
  toDataURL?(type?: string): string
}

export type Assets = {
  finale: CanvasImageSource
  stamps: Record<StampId, CanvasImageSource>
  /** The camera trap photo, when the visitor took it. */
  trap?: CanvasImageSource | null
}

export type Deps = {
  createCanvas: (width: number, height: number) => CanvasLike
  loadImage: (src: string) => Promise<CanvasImageSource>
  /** Makes sure the fonts used for these texts are ready before drawing. */
  loadFonts: (texts: readonly string[]) => Promise<void>
}

/** Wraps `text` into lines no wider than `maxWidth` (using the font set on `ctx`). */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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

function roundedRect(ctx: CanvasRenderingContext2D, r: Rect, radius: number) {
  ctx.beginPath()
  ctx.roundRect(r.x, r.y, r.width, r.height, radius)
}

/** The image with its colors turned to grey, drawn on a small canvas (works in every browser). */
function greyscale(image: CanvasImageSource, size: number, createCanvas: Deps['createCanvas']): CanvasLike {
  const c = createCanvas(size, size)
  const cx = c.getContext('2d')
  if (!cx) return c
  cx.drawImage(image, 0, 0, size, size)
  const px = cx.getImageData(0, 0, size, size)
  for (let i = 0; i < px.data.length; i += 4) {
    const g = 0.3 * px.data[i]! + 0.59 * px.data[i + 1]! + 0.11 * px.data[i + 2]!
    px.data[i] = px.data[i + 1] = px.data[i + 2] = g * 0.9
  }
  cx.putImageData(px, 0, 0)
  return c
}

/** The largest font size (from `start` down to `min`) at which `text` fits in `maxWidth`. */
function fitSize(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, start: number, min: number, maxWidth: number): number {
  let size = start
  ctx.font = font(size)
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 4
    ctx.font = font(size)
  }
  return size
}

/** The front: the picture with a soft vignette, the name, the title and the four stamps. */
export function drawFront(ctx: CanvasRenderingContext2D, r: Rect, data: PostcardData, assets: Assets, createCanvas: Deps['createCanvas']): void {
  ctx.save()
  roundedRect(ctx, r, 14)
  ctx.clip()
  ctx.drawImage(assets.finale, r.x, r.y, r.width, r.height)

  // Soft vignette: the corners and the bottom go deep indigo, so the writing is easy to read.
  const vignette = ctx.createRadialGradient(r.x + r.width / 2, r.y + r.height * 0.45, r.height * 0.3, r.x + r.width / 2, r.y + r.height * 0.45, r.width * 0.72)
  vignette.addColorStop(0, 'rgba(15,17,54,0)')
  vignette.addColorStop(1, 'rgba(15,17,54,0.5)')
  ctx.fillStyle = vignette
  ctx.fillRect(r.x, r.y, r.width, r.height)
  const bottom = ctx.createLinearGradient(0, r.y + r.height * 0.4, 0, r.y + r.height)
  bottom.addColorStop(0, 'rgba(15,17,54,0)')
  bottom.addColorStop(1, 'rgba(15,17,54,0.55)')
  ctx.fillStyle = bottom
  ctx.fillRect(r.x, r.y, r.width, r.height)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = postcard.frontText
  ctx.shadowColor = 'rgba(15,17,54,0.85)'
  ctx.shadowBlur = 18

  // The name, large, in handwriting. Without a name the game's own name takes its place.
  const big = data.name || script.postcard.game
  const size = fitSize(ctx, big, (s) => `700 ${s}px ${HAND}`, 150, 56, r.width - 120)
  ctx.font = `700 ${size}px ${HAND}`
  ctx.fillText(big, r.x + r.width / 2, r.y + r.height * 0.6)

  // The title of the leopard's ending, below it.
  ctx.font = `38px ${SERIF}`
  ctx.fillText(data.title, r.x + r.width / 2, r.y + r.height * 0.6 + 58)
  ctx.shadowBlur = 0
  ctx.shadowColor = 'transparent'

  // The four stamps: lit ones in full color with a soft glow, the others grey.
  const d = 104
  const gap = 36
  const rowWidth = data.stamps.length * d + (data.stamps.length - 1) * gap
  const sy = r.y + r.height - d - 34
  data.stamps.forEach((s, i) => {
    const sx = r.x + (r.width - rowWidth) / 2 + i * (d + gap)
    const img = assets.stamps[s.id]
    if (s.lit) {
      ctx.save()
      ctx.shadowColor = s.color
      ctx.shadowBlur = 26
      ctx.drawImage(img, sx, sy, d, d)
      ctx.restore()
      ctx.drawImage(img, sx, sy, d, d)
    } else {
      ctx.globalAlpha = 0.85
      ctx.drawImage(greyscale(img, 128, createCanvas) as unknown as CanvasImageSource, sx, sy, d, d)
      ctx.globalAlpha = 1
    }
  })

  // The small line at the very bottom: "A museum that hopes to never exist."
  ctx.textAlign = 'center'
  ctx.fillStyle = palette.lamp
  ctx.globalAlpha = 0.85
  ctx.font = `17px ${MONO}`
  ctx.fillText(data.frontNote, r.x + r.width / 2, r.y + r.height - 11)
  ctx.globalAlpha = 1
  ctx.restore()
}

/** The back: cream paper, the cub's letter, a paw print, Üki's wax seal, the date and the address. */
export function drawBack(ctx: CanvasRenderingContext2D, r: Rect, data: PostcardData, assets: Assets): void {
  ctx.save()
  roundedRect(ctx, r, 14)
  ctx.clip()

  // Cream paper with a soft light in the middle and a fine grain.
  const paper = ctx.createRadialGradient(r.x + r.width * 0.5, r.y + r.height * 0.4, 40, r.x + r.width * 0.5, r.y + r.height * 0.5, r.width * 0.75)
  paper.addColorStop(0, '#fbf3e1')
  paper.addColorStop(1, postcard.paper)
  ctx.fillStyle = paper
  ctx.fillRect(r.x, r.y, r.width, r.height)
  const rand = seededRandom(11)
  ctx.fillStyle = 'rgba(111,82,56,0.07)'
  for (let i = 0; i < 1400; i++) ctx.fillRect(r.x + rand() * r.width, r.y + rand() * r.height, 1.6, 1.6)

  // The letter, on the left. The font shrinks a little if a letter is long.
  const left = r.x + 56
  const colWidth = r.width * 0.58
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = postcard.ink
  const paragraphs = data.letter.paragraphs
  let size = 34
  let lines: string[][] = []
  for (; size >= 22; size -= 2) {
    ctx.font = `400 ${size}px ${HAND}`
    lines = paragraphs.map((p) => wrapText(ctx, p, colWidth))
    ctx.font = `400 ${Math.round(size * 0.82)}px ${HAND}`
    const hopeLines = wrapText(ctx, data.letter.hope, colWidth).length
    const count = lines.reduce((n, l) => n + l.length, 0) + 2 + hopeLines * 0.85 + 1
    if (count * size * 1.3 + 100 <= r.height - 80) break
  }
  const lineHeight = size * 1.3
  let y = r.y + 40 + size * 1.3
  ctx.font = `700 ${size + 8}px ${HAND}`
  ctx.fillText(data.letter.salutation, left, y)
  y += lineHeight * 1.2
  ctx.font = `400 ${size}px ${HAND}`
  lines.forEach((para, i) => {
    para.forEach((line) => {
      ctx.fillText(line, left, y)
      y += lineHeight
    })
    if (i < lines.length - 1) y += lineHeight * 0.25
  })

  // The paw-print signature.
  const paw = 74
  ctx.save()
  ctx.translate(left + 6, y + 6)
  ctx.scale(paw / PAW_BOX, paw / PAW_BOX)
  ctx.rotate(-0.12)
  ctx.globalAlpha = 0.85
  ctx.fill(new Path2D(PAW_PATH))
  ctx.restore()

  // The line of hope, under the letter and its paw print.
  ctx.font = `400 ${Math.round(size * 0.82)}px ${HAND}`
  ctx.globalAlpha = 0.85
  let hy = y + paw + 26
  for (const line of wrapText(ctx, data.letter.hope, colWidth)) {
    ctx.fillText(line, left, hy)
    hy += lineHeight * 0.85
  }
  ctx.globalAlpha = 1

  // A thin line between the letter and the right side.
  const dividerX = r.x + r.width * 0.66
  ctx.strokeStyle = 'rgba(34,48,90,0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(dividerX, r.y + 44)
  ctx.lineTo(dividerX, r.y + r.height - 44)
  ctx.stroke()

  // Üki's wax seal, turned -8 degrees.
  const sealSize = 190
  const cx = r.x + r.width * 0.83
  const cy = r.y + r.height * 0.3
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate((-8 * Math.PI) / 180)
  ctx.translate(-sealSize / 2, -sealSize / 2)
  drawWaxSeal(ctx, sealSize) // paths, not an SVG picture: an SVG image can taint the canvas
  ctx.restore()

  // The camera trap photo, a small print turned 5 degrees, between the seal and the small print.
  if (assets.trap) {
    const pw = 176
    const ph = pw / 1.5
    const border = 9
    ctx.save()
    ctx.translate(r.x + r.width * 0.83, r.y + r.height * 0.565)
    ctx.rotate((5 * Math.PI) / 180)
    ctx.shadowColor = 'rgba(34,48,90,0.3)'
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 4
    ctx.fillStyle = palette.snow
    ctx.fillRect(-pw / 2 - border, -ph / 2 - border, pw + 2 * border, ph + 2 * border + 10)
    ctx.shadowColor = 'transparent'
    ctx.drawImage(assets.trap, -pw / 2, -ph / 2, pw, ph)
    ctx.restore()
  }

  // The small print: the museum and the date, then the address.
  ctx.textAlign = 'center'
  ctx.fillStyle = postcard.ink
  ctx.globalAlpha = 0.8
  ctx.font = `19px ${MONO}`
  const rightWidth = r.width * 0.3
  const rightX = r.x + r.width * 0.83
  let fy = r.y + r.height * (assets.trap ? 0.74 : 0.66)
  for (const line of wrapText(ctx, data.footer, rightWidth)) {
    ctx.fillText(line, rightX, fy)
    fy += 28
  }
  if (data.url) ctx.fillText(data.url, rightX, fy + 14)
  ctx.globalAlpha = 1
  ctx.restore()
}

/** Draws both sides onto one canvas of PNG_SIZE (the page is deep blue-hour indigo around them). */
export function drawPostcard(ctx: CanvasRenderingContext2D, data: PostcardData, assets: Assets, createCanvas: Deps['createCanvas']): void {
  const { width: W, height: H } = PNG_SIZE
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, palette.skyTop)
  sky.addColorStop(1, palette.background)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = palette.lamp
  ctx.font = `64px ${SERIF}`
  ctx.fillText(script.postcard.game, W / 2, HEADLINE_Y)

  // A soft shadow under each card.
  for (const r of [FRONT_RECT, BACK_RECT]) {
    ctx.save()
    ctx.shadowColor = 'rgba(8,9,30,0.55)'
    ctx.shadowBlur = 40
    ctx.shadowOffsetY = 14
    ctx.fillStyle = postcard.paper
    roundedRect(ctx, r, 14)
    ctx.fill()
    ctx.restore()
  }
  drawFront(ctx, FRONT_RECT, data, assets, createCanvas)
  drawBack(ctx, BACK_RECT, data, assets)
}

/** Loads the pictures (the finale, the stamps and, if the visitor took it, the camera trap photo: all from this site) and the fonts. */
export async function loadPostcardAssets(data: PostcardData, deps: Deps): Promise<Assets> {
  const texts = [data.name, data.title, data.letter.salutation, ...data.letter.paragraphs, data.letter.hope, data.frontNote, data.footer, data.url, script.postcard.game]
  const [finale, trap, ...stamps] = await Promise.all([
    deps.loadImage(FINALE_IMAGE),
    // A photo that fails to load is simply left off the card.
    data.trapPhoto ? deps.loadImage(data.trapPhoto).catch(() => null) : null,
    ...data.stamps.map((s) => deps.loadImage(s.src)),
    deps.loadFonts(texts),
  ])
  return {
    finale: finale!,
    stamps: Object.fromEntries(data.stamps.map((s, i) => [s.id, stamps[i]!])) as Assets['stamps'],
    trap: (trap as CanvasImageSource | null) ?? null,
  }
}

/** Draws the whole card onto a new canvas of PNG_SIZE. */
export function paintPostcard(data: PostcardData, assets: Assets, deps: Deps): CanvasLike {
  const canvas = deps.createCanvas(PNG_SIZE.width, PNG_SIZE.height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  drawPostcard(ctx, data, assets, deps.createCanvas)
  return canvas
}

/** Loads what the drawing needs, draws it, and returns the canvas (PNG_SIZE). */
export async function renderPostcard(data: PostcardData, deps: Deps): Promise<CanvasLike> {
  return paintPostcard(data, await loadPostcardAssets(data, deps), deps)
}

// ---- the browser's side ----

export const browserDeps: Deps = {
  createCanvas(width, height) {
    const c = document.createElement('canvas')
    c.width = width
    c.height = height
    return c
  },
  loadImage(src) {
    // Same-origin pictures only. The image is drawn only after it is loaded AND decoded.
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = async () => {
        try {
          await img.decode()
        } catch {
          // Some browsers reject decode() for an image that is already usable: it is loaded, so go on.
        }
        resolve(img)
      }
      img.onerror = () => reject(new Error(`Could not load ${src}`))
      img.src = src
    })
  },
  async loadFonts(texts) {
    const sample = texts.join(' ')
    try {
      await Promise.all([
        document.fonts.load(`700 150px Caveat`, sample),
        document.fonts.load(`700 42px Caveat`, sample),
        document.fonts.load(`400 34px Caveat`, sample),
        document.fonts.load(`64px Forum`, sample),
        document.fonts.load(`38px Forum`, sample),
        document.fonts.load(`19px "PT Mono"`, sample),
      ])
      await document.fonts.ready
    } catch (error) {
      // Draw with the fallback fonts rather than not at all.
      console.warn('[postcard] fonts did not load, drawing with fallback fonts', error)
    }
  },
}

/** The steps of saving, named so a failure says which one broke. */
export type SaveStep = 'load' | 'render' | 'encode' | 'download'

async function step<T>(name: SaveStep, work: () => T | Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    console.error(`[postcard] step "${name}" failed`, error)
    throw error
  }
}

/** The canvas as a PNG: toBlob, or (if that gives nothing) toDataURL. A tainted canvas throws here. */
export async function encodePng(canvas: CanvasLike): Promise<Blob> {
  if (canvas.toBlob) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob!(resolve, 'image/png'))
    if (blob) return blob
  }
  const url = canvas.toDataURL?.('image/png')
  if (url?.startsWith('data:image/png;base64,')) {
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
    return new Blob([bytes], { type: 'image/png' })
  }
  throw new Error('The canvas gave no PNG (toBlob returned nothing)')
}

/** True when a link's `download` attribute works here. Old iPhones and iPads (before iOS 13) lack it. */
export function supportsDownload(): boolean {
  return typeof document !== 'undefined' && 'download' in document.createElement('a')
}

/**
 * Call this straight from the click, before anything is awaited: a browser without `download`
 * gets a new tab for the picture, and only a click may open one. Returns null when it is not needed.
 */
export function prepareFallbackTab(): Window | null {
  return supportsDownload() ? null : window.open('', '_blank')
}

/** The picture in a plain page: the picture and "Long-press the picture to save it". */
function showInTab(tab: Window, url: string, fileName: string): void {
  const doc = tab.document
  doc.title = fileName
  doc.body.style.cssText = `margin:0;padding:16px;background:${palette.background};color:${palette.cream};font:20px ${SERIF};text-align:center`
  const note = doc.createElement('p')
  note.textContent = script.postcard.longPress
  const img = doc.createElement('img')
  img.src = url
  img.alt = fileName
  img.style.cssText = 'display:block;max-width:100%;height:auto;margin:0 auto'
  doc.body.replaceChildren(note, img)
}

/**
 * Hands the picture to the visitor: a download where links can download, otherwise the picture in
 * the prepared new tab. The temporary address is let go after a delay (the download has started).
 */
export function deliverPng(blob: Blob, fileName: string, tab: Window | null): 'saved' | 'opened' {
  const url = URL.createObjectURL(blob)
  if (supportsDownload()) {
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    return 'saved'
  }
  if (!tab) {
    URL.revokeObjectURL(url)
    throw new Error('This browser cannot download the picture and the new tab was blocked')
  }
  showInTab(tab, url, fileName)
  window.setTimeout(() => URL.revokeObjectURL(url), 10 * 60_000)
  return 'opened'
}

export type SaveResult = 'saved' | 'opened' | 'failed'

/**
 * Draws the postcard and saves "ghosts-of-the-steppe-{name}.png". Each step (load, render, encode,
 * download) logs its own exception with console.error; only a real failure gives 'failed'.
 */
export async function savePostcard(data: PostcardData, deps: Deps = browserDeps, tab: Window | null = null): Promise<SaveResult> {
  try {
    const assets = await step('load', () => loadPostcardAssets(data, deps))
    const canvas = await step('render', () => paintPostcard(data, assets, deps))
    const blob = await step('encode', () => encodePng(canvas))
    return await step('download', () => deliverPng(blob, postcardFileName(data.name), tab))
  } catch {
    tab?.close()
    return 'failed'
  }
}
