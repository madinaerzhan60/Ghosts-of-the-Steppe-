// Üki's wax seal as SVG markup: an amber-red blob of wax with an uneven edge and a simple, cute
// owl face pressed into it (the head, tufts, eyes and beak are Üki's own shapes). It is a string
// so the screen (inline <svg>) and the saved picture (drawn from an <img>) use the same drawing.

import { BEAK_PATH, EAR_LEFT_PATH, EAR_RIGHT_PATH, EYE, HEAD, HEAD_PATH, ellipsePoints, smoothClosed } from '../guide/ukiShapes.ts'
import { postcard } from './postcardColors.ts'

export const SEAL_BOX = 200

/** The wax: a round blob, a little different in every direction. */
export const WAX_PATH = smoothClosed(ellipsePoints(100, 100, 86, 84, 22, 8, 5.5, 5))
/** A thinner blob inside: the raised rim of the seal. */
export const RIM_PATH = smoothClosed(ellipsePoints(100, 100, 70, 68, 28, 3, 1.6, 0))

/** The shapes of Üki's face, shared by the SVG above and the canvas drawing (waxSealCanvas.ts). */
export const FACE_SHAPES = {
  paths: [EAR_LEFT_PATH, EAR_RIGHT_PATH, HEAD_PATH],
  eyes: [EYE.lx, EYE.rx].map((x) => ({ cx: x, cy: EYE.y, r: EYE.r })),
  beak: BEAK_PATH,
  head: { cx: HEAD.cx, cy: HEAD.cy },
}

/** Üki's face, centred on (0, 0) in head units; scaled into the seal below. */
function face(fill: string, stroke: string): string {
  const eyes = [EYE.lx, EYE.rx]
    .map(
      (x) =>
        `<circle cx="${x}" cy="${EYE.y}" r="${EYE.r}" fill="${fill}" stroke="${stroke}" stroke-width="5"/>` +
        `<circle cx="${x}" cy="${EYE.y + 2}" r="${EYE.r * 0.45}" fill="${stroke}" opacity="0.85"/>`,
    )
    .join('')
  return (
    `<g fill="${fill}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round">` +
    `<path d="${EAR_LEFT_PATH}"/><path d="${EAR_RIGHT_PATH}"/><path d="${HEAD_PATH}"/></g>` +
    eyes +
    `<path d="${BEAK_PATH}" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>`
  )
}

/** Where the owl sits: his head fills about 60% of the seal. */
export const FIT = `translate(100 104) scale(0.45) translate(${-HEAD.cx} ${-(HEAD.cy - 6)})`

/** The inside of the seal's <svg viewBox="0 0 200 200">. */
export const WAX_SEAL_MARKUP =
  `<defs>` +
  `<radialGradient id="uki-wax" cx="0.4" cy="0.35" r="0.8">` +
  `<stop offset="0" stop-color="${postcard.waxLight}"/>` +
  `<stop offset="0.6" stop-color="${postcard.wax}"/>` +
  `<stop offset="1" stop-color="${postcard.waxDark}"/>` +
  `</radialGradient>` +
  `</defs>` +
  // soft shadow of the wax on the paper
  `<path d="${WAX_PATH}" fill="${postcard.waxDark}" opacity="0.28" transform="translate(4 6)"/>` +
  `<path d="${WAX_PATH}" fill="url(#uki-wax)"/>` +
  // the raised rim: a light edge up-left, a dark edge down-right
  `<path d="${RIM_PATH}" fill="none" stroke="${postcard.waxLight}" stroke-width="3" opacity="0.55" transform="translate(-1.5 -1.5)"/>` +
  `<path d="${RIM_PATH}" fill="none" stroke="${postcard.waxDark}" stroke-width="3" opacity="0.55" transform="translate(1.5 1.5)"/>` +
  // the owl, embossed: a dark copy below-right, a light copy above-left, then the wax-colored face
  `<g transform="${FIT}">` +
  `<g transform="translate(5 6)">${face(postcard.waxDark, postcard.waxDark)}</g>` +
  `<g transform="translate(-4 -4)">${face(postcard.waxLight, postcard.waxLight)}</g>` +
  face(postcard.wax, postcard.waxDark) +
  `</g>`

/** A whole <svg> document, for drawing the seal onto a canvas. */
export function waxSealSvg(size = 400): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SEAL_BOX} ${SEAL_BOX}" width="${size}" height="${size}">${WAX_SEAL_MARKUP}</svg>`
}
