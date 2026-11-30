import { palette } from '../theme/palette'
import { HALL } from './hallTextures'
import { CORRIDOR } from './layout'
import { useHallTexture } from './useHallTexture'

/** How wide each rug is, metres. Its length follows the picture (a whole rug with fringes at both ends). */
const RUG_WIDTH = 1.35
const GAP = 0.35
/** Where the first rug starts and the last one may end (the entrance and the finale window). */
const START_Z = -1.2
const END_Z = -CORRIDOR.length + 1.6

/**
 * The carpet down the centre of the corridor: the runner picture (a whole rug, transparent outside)
 * laid end to end, each one in its own proportions. Just above the floor, below the light pools.
 */
export function Runner() {
  const { texture, aspect, ready } = useHallTexture(HALL.runner)
  if (!ready) return null
  const rugLength = RUG_WIDTH / aspect
  const span = START_Z - END_Z
  const count = Math.max(1, Math.floor((span + GAP) / (rugLength + GAP)))
  const used = count * rugLength + (count - 1) * GAP
  const first = START_Z - (span - used) / 2 - rugLength / 2

  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, first - i * (rugLength + GAP)]}>
          <planeGeometry args={[RUG_WIDTH, rugLength]} />
          <meshStandardMaterial
            map={texture}
            color="#ffffff"
            emissive={palette.lamp}
            emissiveMap={texture}
            emissiveIntensity={0.16}
            transparent
            alphaTest={0.4}
            roughness={0.95}
          />
        </mesh>
      ))}
    </group>
  )
}
