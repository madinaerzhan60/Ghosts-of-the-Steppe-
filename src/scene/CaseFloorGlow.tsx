import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, type MeshBasicMaterial } from 'three'
import { animalColor } from '../content/animalColor'
import { lanternLevel } from '../lantern/lanternStore'
import { getGlowTexture } from '../opening/glowTexture'
import type { CaseDef } from './layout'

const BASE_OPACITY = 0.26
const LIT_BONUS = 0.22

/**
 * A soft pool of the animal's own colored light on the glossy floor in front of its
 * case: the floor "reflects" the case. It gets brighter when the lantern is lit.
 * Local origin = case group.
 */
export function CaseFloorGlow({ def }: { def: CaseDef }) {
  const color = useMemo(() => new Color(animalColor(def.animal)), [def.animal])
  const material = useRef<MeshBasicMaterial>(null)
  useFrame(() => {
    if (material.current) material.current.opacity = BASE_OPACITY + LIT_BONUS * lanternLevel(def.id)
  })
  return (
    // Toward the corridor centre, where the visitor stands.
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-def.side * 1.0, 0.015, 0.2]} renderOrder={1}>
      <planeGeometry args={[4.2, 4.2]} />
      <meshBasicMaterial
        ref={material}
        map={getGlowTexture()}
        color={color}
        transparent
        opacity={BASE_OPACITY}
        blending={AdditiveBlending}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  )
}
