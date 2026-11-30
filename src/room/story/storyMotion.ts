/** How much the illustrated scenes move. One place, so the limits are easy to check. */

/** Pictures start at scale 1.0 and breathe up to 1.03 and back (12 s each way). Videos stay at 1.0. */
export const IMAGE_ZOOM_MIN = 1.0
export const IMAGE_ZOOM_MAX = 1.03
/** Pointer / tilt leans a picture at most this many pixels. Videos do not lean. */
export const LEAN_PX = 6
/** The scene canvas never renders above this device pixel ratio. */
export const MAX_DPR = 2
