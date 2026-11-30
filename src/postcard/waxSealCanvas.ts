// Üki's wax seal drawn straight onto a canvas with paths (Path2D) and gradients, from the same shape
// data as the SVG seal on screen (waxSeal.ts). No SVG image is ever drawn onto the canvas: in some
// browsers that taints the canvas and makes toBlob / toDataURL throw.

import { postcard } from './postcardColors.ts'
import { FACE_SHAPES, RIM_PATH, SEAL_BOX, WAX_PATH } from './waxSeal.ts'

/** The face in one fill and one outline color, like `face()` in waxSeal.ts. */
function drawFace(ctx: CanvasRenderingContext2D, fill: string, stroke: string): void {
  ctx.lineJoin = 'round'
  ctx.fillStyle = fill
  ctx.strokeStyle = stroke
  ctx.lineWidth = 5
  for (const d of FACE_SHAPES.paths) {
    const path = new Path2D(d)
    ctx.fill(path)
    ctx.stroke(path)
  }
  for (const eye of FACE_SHAPES.eyes) {
    ctx.beginPath()
    ctx.arc(eye.cx, eye.cy, eye.r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.save()
    ctx.globalAlpha *= 0.85
    ctx.fillStyle = stroke
    ctx.beginPath()
    ctx.arc(eye.cx, eye.cy + 2, eye.r * 0.45, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  const beak = new Path2D(FACE_SHAPES.beak)
  ctx.lineWidth = 4
  ctx.fill(beak)
  ctx.stroke(beak)
}

/** Draws the seal into a square of `size` px with its top-left corner at (0, 0). */
export function drawWaxSeal(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.save()
  ctx.scale(size / SEAL_BOX, size / SEAL_BOX)
  const wax = new Path2D(WAX_PATH)
  const rim = new Path2D(RIM_PATH)

  // The wax's soft shadow on the paper, then the wax with its gradient (light up-left).
  ctx.save()
  ctx.translate(4, 6)
  ctx.globalAlpha = 0.28
  ctx.fillStyle = postcard.waxDark
  ctx.fill(wax)
  ctx.restore()
  const gradient = ctx.createRadialGradient(83, 75, 0, 83, 75, 138)
  gradient.addColorStop(0, postcard.waxLight)
  gradient.addColorStop(0.6, postcard.wax)
  gradient.addColorStop(1, postcard.waxDark)
  ctx.fillStyle = gradient
  ctx.fill(wax)

  // The raised rim: a light edge up-left, a dark edge down-right.
  ctx.lineWidth = 3
  for (const [color, shift] of [[postcard.waxLight, -1.5], [postcard.waxDark, 1.5]] as const) {
    ctx.save()
    ctx.translate(shift, shift)
    ctx.globalAlpha = 0.55
    ctx.strokeStyle = color
    ctx.stroke(rim)
    ctx.restore()
  }

  // The owl, embossed: a dark copy below-right, a light copy above-left, then the wax-colored face.
  ctx.translate(100, 104)
  ctx.scale(0.45, 0.45)
  ctx.translate(-FACE_SHAPES.head.cx, -(FACE_SHAPES.head.cy - 6))
  for (const [dx, dy, fill, stroke] of [
    [5, 6, postcard.waxDark, postcard.waxDark],
    [-4, -4, postcard.waxLight, postcard.waxLight],
    [0, 0, postcard.wax, postcard.waxDark],
  ] as const) {
    ctx.save()
    ctx.translate(dx, dy)
    drawFace(ctx, fill, stroke)
    ctx.restore()
  }
  ctx.restore()
}
