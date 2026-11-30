import { useEffect } from 'react'
import { REDUCED_MOTION } from '../../config/quality'
import { tiltToPoint } from './parallax'
import { parallaxLive } from './parallaxLive'

type OrientationWithPermission = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }

/**
 * Feeds `parallaxLive` from the mouse, or from device tilt on phones (asking permission where the
 * browser requires it). Without either, ParallaxDriver lets the picture drift slowly.
 * Nothing is listened to with reduced motion.
 */
export function useParallaxInput() {
  useEffect(() => {
    if (REDUCED_MOTION) return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      parallaxLive.targetX = e.clientX / Math.max(1, window.innerWidth)
      parallaxLive.targetY = 1 - e.clientY / Math.max(1, window.innerHeight)
      parallaxLive.mouseAt = performance.now()
    }
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null && e.gamma === null) return // laptops report empty readings
      const p = tiltToPoint(e.beta, e.gamma)
      parallaxLive.targetX = p.x
      parallaxLive.targetY = p.y
      parallaxLive.tiltAt = performance.now()
    }
    // iOS only gives tilt after the visitor allows it, and only from a tap.
    const ask = () => {
      const D = (window as unknown as { DeviceOrientationEvent?: OrientationWithPermission }).DeviceOrientationEvent
      if (typeof D?.requestPermission === 'function') D.requestPermission().catch(() => undefined)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('deviceorientation', onTilt)
    window.addEventListener('pointerdown', ask, { once: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('deviceorientation', onTilt)
      window.removeEventListener('pointerdown', ask)
    }
  }, [])
}
