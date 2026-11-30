import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import { AdditiveBlending, CanvasTexture, type MeshBasicMaterial } from 'three'
import { palette } from '../theme/palette'
import { CORRIDOR } from './layout'

const MAX_OPACITY = 0.28

/** Warm pool of light on the floor in front of the finale window. Grows as the window opens (0..1). */
export function DoorwayFloorGlow({ open }: { open: RefObject<number> }) {
  const material = useRef<MeshBasicMaterial>(null)
  const map = useMemo(() => {
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.35)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
    return new CanvasTexture(canvas)
  }, [])

  useFrame(() => {
    if (material.current) material.current.opacity = MAX_OPACITY * (open.current ?? 0)
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -CORRIDOR.length + 2.5]} renderOrder={1}>
      <planeGeometry args={[6, 6]} />
      <meshBasicMaterial
        ref={material}
        map={map}
        color={palette.ghost}
        transparent
        opacity={0}
        blending={AdditiveBlending}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  )
}
