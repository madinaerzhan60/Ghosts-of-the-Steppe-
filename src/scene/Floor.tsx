import { useMemo } from 'react'
import { palette } from '../theme/palette'
import { HALL, tiled } from './hallTextures'
import { CORRIDOR } from './layout'

const { length, width } = CORRIDOR

/** One parquet tile covers this many metres (each way). */
export const PARQUET_TILE = 1.5

/**
 * Warm herringbone parquet (public/hall/floor.webp). Specular highlights only, no reflection pass:
 * the colored pools of light in front of each case (CaseFloorGlow) fake the reflection.
 */
export function Floor() {
  const map = useMemo(() => tiled(HALL.floor, width / PARQUET_TILE, length / PARQUET_TILE), [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -length / 2]}>
      <planeGeometry args={[width, length]} />
      <meshStandardMaterial
        color="#ffffff"
        map={map}
        emissive={palette.lamp}
        emissiveMap={map}
        emissiveIntensity={0.2}
        roughness={0.45}
        metalness={0.1}
      />
    </mesh>
  )
}
