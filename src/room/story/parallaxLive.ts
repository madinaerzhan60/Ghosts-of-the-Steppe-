/** The pointer / tilt / drift point (0..1, y up) the scene leans toward. `x`, `y` are the smoothed values the layers read. */
export const parallaxLive = {
  targetX: 0.5,
  targetY: 0.5,
  x: 0.5,
  y: 0.5,
  /** performance.now() of the last device-tilt reading, or 0. */
  tiltAt: 0,
  /** performance.now() of the last mouse move, or 0. */
  mouseAt: 0,
}
