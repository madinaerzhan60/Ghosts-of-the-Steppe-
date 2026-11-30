import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { updateCaseSounds } from '../audio/caseAmbience'
import { isLit } from '../lantern/lanternStore'
import { CASES } from './layout'

/** Seconds between two updates of the case sounds (they fade slowly anyway). */
const EVERY = 0.2

/** Each lit case is heard softly near it: its loudness follows the visitor's distance to the case. */
export function CaseSounds() {
  const last = useRef(0)
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime
    if (t - last.current < EVERY) return
    last.current = t
    updateCaseSounds(
      CASES.map((c) => ({
        id: c.id,
        animal: c.animal,
        lit: isLit(c.id),
        distance: Math.hypot(camera.position.x - c.x, camera.position.z - c.z),
      })),
    )
  })
  return null
}
