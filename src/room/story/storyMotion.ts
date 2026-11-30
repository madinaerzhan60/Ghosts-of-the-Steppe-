/** How much the illustrated scenes move. One place, so the limits are easy to check. */

/** Pictures start at scale 1.0 and breathe up to 1.03 and back (12 s each way). Videos stay at 1.0. */
export const IMAGE_ZOOM_MIN = 1.0
export const IMAGE_ZOOM_MAX = 1.03
/** Pointer / tilt leans a picture at most this many pixels. Videos do not lean. */
export const LEAN_PX = 6
/** The scene canvas never renders above this device pixel ratio. */
export const MAX_DPR = 2

/** Pictures breathe slowly: 12 s from 1.0 to 1.03, 12 s back. */
export const BREATH_PERIOD_S = 24

/**
 * The zoom of the picture of a scene `seconds` after the page started. A scene with a video keeps its
 * picture (the video's poster) still at exactly 1.0 underneath, and so does reduced motion: no scale,
 * no breathing, so the video fades in over the very same pixels.
 */
export function pictureZoom(hasVideo: boolean, reduced: boolean, seconds: number): number {
  if (hasVideo || reduced || !Number.isFinite(seconds)) return IMAGE_ZOOM_MIN
  const breath = 0.5 - 0.5 * Math.cos((2 * Math.PI * seconds) / BREATH_PERIOD_S)
  return IMAGE_ZOOM_MIN + (IMAGE_ZOOM_MAX - IMAGE_ZOOM_MIN) * breath
}
