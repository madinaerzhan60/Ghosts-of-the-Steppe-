import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BoxGeometry, Color, type LineBasicMaterial, type MeshStandardMaterial } from 'three'
import { lanternLevel } from '../lantern/lanternStore'
import { palette } from '../theme/palette'

type Props = {
  caseId: string
  position: [number, number, number]
  width: number
  height: number
}

const GLASS_OPACITY = 0.1
const EDGE_OPACITY = 0.3
const LIT_EDGE_OPACITY = 0.55

const cold = new Color(palette.fog)
const warm = new Color(palette.lamp)

/**
 * Simple transparent glass box over the statue (no transmission). It stays whole.
 * When the lantern is lit its edges warm up and glow a little more.
 */
export function CaseGlass({ caseId, position, width, height }: Props) {
  const edges = useMemo(() => new BoxGeometry(width, height, width), [width, height])
  const glass = useRef<MeshStandardMaterial>(null)
  const lines = useRef<LineBasicMaterial>(null)

  useFrame(() => {
    const k = lanternLevel(caseId)
    if (glass.current) {
      glass.current.opacity = GLASS_OPACITY * (1 + 0.6 * k)
      glass.current.color.copy(cold).lerp(warm, k)
    }
    if (lines.current) {
      lines.current.opacity = EDGE_OPACITY + (LIT_EDGE_OPACITY - EDGE_OPACITY) * k
      lines.current.color.copy(cold).lerp(warm, k)
    }
  })

  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[width, height, width]} />
        <meshStandardMaterial
          ref={glass}
          color={palette.fog}
          transparent
          opacity={GLASS_OPACITY}
          roughness={0.05}
          depthWrite={false}
        />
      </mesh>

      {/* Faint teal edges so the glass reads in the dark */}
      <lineSegments>
        <edgesGeometry args={[edges]} />
        <lineBasicMaterial ref={lines} color={palette.fog} transparent opacity={EDGE_OPACITY} />
      </lineSegments>
    </group>
  )
}
