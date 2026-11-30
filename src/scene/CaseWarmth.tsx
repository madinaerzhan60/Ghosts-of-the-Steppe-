import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, MathUtils, type MeshBasicMaterial, type PointLight } from 'three'
import { LIGHT_MODE } from '../config/quality'
import { lanternLevel } from '../lantern/lanternStore'
import { palette } from '../theme/palette'

type Props = {
  caseId: string
  /** Centre of the glass box, local to the case group. */
  position: [number, number, number]
  width: number
  height: number
}

/** Brightest point light inside a lit case. */
const MAX_INTENSITY = 7
/** How strongly the air inside the glass glows when the case is full of light. */
const MAX_GLOW = 0.2

/**
 * The warm light of a lit lantern: the whole case fills with it (0.8 s, see lanternState)
 * through a soft additive glow inside the glass and a point light that falls on the animal.
 * Always mounted (at zero) so lighting a case never recompiles the scene's materials.
 */
export function CaseWarmth({ caseId, position, width, height }: Props) {
  const glow = useRef<MeshBasicMaterial>(null)
  const light = useRef<PointLight>(null)

  useFrame(() => {
    const k = MathUtils.smoothstep(lanternLevel(caseId), 0, 1)
    if (glow.current) glow.current.opacity = MAX_GLOW * k
    if (light.current) light.current.intensity = MAX_INTENSITY * k
  })

  const inset = 0.96
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[width * inset, height * inset, width * inset]} />
        <meshBasicMaterial
          ref={glow}
          color={palette.lamp}
          transparent
          opacity={0}
          blending={AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      {!LIGHT_MODE && <pointLight ref={light} color={palette.lamp} intensity={0} distance={3.2} decay={2} />}
    </group>
  )
}
