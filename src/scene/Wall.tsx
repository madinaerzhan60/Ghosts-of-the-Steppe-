import { useMemo } from 'react'
import { palette } from '../theme/palette'
import { HALL, tiled } from './hallTextures'

type Props = {
  position: [number, number, number]
  rotation?: [number, number, number]
  width: number
  height: number
}

/** One wallpaper tile covers this many metres (each way). */
export const WALLPAPER_TILE = 1.2

/**
 * A wall covered in the deep indigo damask wallpaper (public/hall/wallpaper.webp), repeated in
 * ~1.2 m tiles. Mirror-repeat hides the tile's seams. A little warm self-glow keeps it readable
 * between the lamps, never black.
 */
export function Wall({ position, rotation, width, height }: Props) {
  const map = useMemo(() => tiled(HALL.wallpaper, width / WALLPAPER_TILE, height / WALLPAPER_TILE), [width, height])
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial
        color="#ffffff"
        map={map}
        emissive={palette.lamp}
        emissiveMap={map}
        emissiveIntensity={0.32}
        roughness={0.92}
      />
    </mesh>
  )
}
