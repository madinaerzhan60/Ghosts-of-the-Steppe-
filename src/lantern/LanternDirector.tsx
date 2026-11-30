import { useFrame } from '@react-three/fiber'
import { tickLanterns } from './lanternStore'

/** Runs the lanterns' clock, once per frame. Never jumps after a tab switch. */
export function LanternDirector() {
  useFrame((_, delta) => {
    tickLanterns(Math.min(delta, 0.1))
  })
  return null
}
