import { useMemo } from 'react'
import { palette } from '../theme/palette'
import { CORRIDOR, HALF_WIDTH } from './layout'
import { getWoodPanelTexture } from './woodPanelTexture'

/** The wood panelling covers the lower metre of the walls. */
export const WAINSCOT_HEIGHT = 1.0
/** One raised panel is this wide, metres. */
const BAY = 1.2
const DEPTH = 0.04
const TRIM = { h: 0.03, d: 0.06 }

/**
 * Dark wood wainscot on the lower 1 m of both long walls, with a thin gold trim line along its top.
 * Plain boxes with one shared canvas texture: cheap, no extra lights.
 */
export function Wainscot() {
  const { length } = CORRIDOR
  const map = useMemo(() => {
    const t = getWoodPanelTexture().clone()
    t.repeat.set(length / BAY, 1)
    t.needsUpdate = true
    return t
  }, [length])

  return (
    <group>
      {([-1, 1] as const).map((side) => {
        const x = side * (HALF_WIDTH - DEPTH / 2)
        return (
          <group key={side}>
            <mesh position={[x, WAINSCOT_HEIGHT / 2, -length / 2]} rotation={[0, -side * (Math.PI / 2), 0]}>
              <planeGeometry args={[length, WAINSCOT_HEIGHT]} />
              <meshStandardMaterial map={map} color="#ffffff" emissive={palette.wood} emissiveIntensity={0.45} roughness={0.6} metalness={0.05} />
            </mesh>
            {/* The gold trim line */}
            <mesh position={[side * (HALF_WIDTH - TRIM.d / 2), WAINSCOT_HEIGHT + TRIM.h / 2, -length / 2]}>
              <boxGeometry args={[TRIM.d, TRIM.h, length]} />
              <meshStandardMaterial color={palette.gold} emissive={palette.gold} emissiveIntensity={0.35} roughness={0.35} metalness={0.8} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
