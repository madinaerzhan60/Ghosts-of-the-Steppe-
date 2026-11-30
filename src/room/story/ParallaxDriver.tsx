import { useFrame } from '@react-three/fiber'
import { REDUCED_MOTION } from '../../config/quality'
import { driftPoint, lerp, smoothing } from './parallax'
import { parallaxLive } from './parallaxLive'

/** After this long without a mouse move or a tilt reading, the picture drifts by itself. */
const IDLE_MS = 2500
const FOLLOW_RATE = 4

/** Smooths the pointer / tilt target once per frame, so every layer of a crossfade leans the same way. */
export function ParallaxDriver() {
  useFrame(({ clock }, delta) => {
    if (REDUCED_MOTION) return
    const now = performance.now()
    const live = parallaxLive
    const touchOnly = window.matchMedia?.('(pointer: coarse)').matches ?? false
    const quiet = now - Math.max(live.mouseAt, live.tiltAt) > IDLE_MS
    // Phones without tilt drift slowly; a desktop mouse that stopped simply stays where it was.
    if (touchOnly && quiet) {
      const d = driftPoint(clock.elapsedTime)
      live.targetX = d.x
      live.targetY = d.y
    }
    const k = smoothing(delta, FOLLOW_RATE)
    live.x = lerp(live.x, live.targetX, k)
    live.y = lerp(live.y, live.targetY, k)
  })
  return null
}
