import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, type Group } from 'three'
import { LIGHT_MODE, REDUCED_MOTION } from '../config/quality'
import { getGlowTexture } from '../opening/glowTexture'
import { palette } from '../theme/palette'
import { PENDANT } from './hallDecor'
import { CORRIDOR } from './layout'

/**
 * A brass pendant lamp hanging from the ceiling on a long cord, with a warm bulb and a soft glow
 * around it. It sways a hair. Real point lights only outside light mode (they cost every pixel).
 */
export function PendantLamp({ z, seed }: { z: number; seed: number }) {
  const swing = useRef<Group>(null)
  const cord = CORRIDOR.height - PENDANT.dropTo

  useFrame(({ clock }) => {
    if (!swing.current || REDUCED_MOTION) return
    const t = clock.elapsedTime
    swing.current.rotation.z = 0.012 * Math.sin(t * 0.6 + seed)
    swing.current.rotation.x = 0.008 * Math.sin(t * 0.47 + seed * 1.7)
  })

  return (
    <group ref={swing} position={[0, CORRIDOR.height, z]}>
      <mesh position={[0, -cord / 2, 0]}>
        <cylinderGeometry args={[0.008, 0.008, cord, 6]} />
        <meshStandardMaterial color={palette.wood} roughness={0.8} />
      </mesh>
      {/* The brass shade, open at the bottom */}
      <mesh position={[0, -cord - 0.08, 0]}>
        <coneGeometry args={[0.26, 0.2, 24, 1, true]} />
        <meshStandardMaterial color={palette.gold} emissive={palette.gold} emissiveIntensity={0.25} roughness={0.35} metalness={0.85} side={2} />
      </mesh>
      <mesh position={[0, -cord - 0.16, 0]}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshBasicMaterial color={palette.lamp} fog={false} />
      </mesh>
      <sprite position={[0, -cord - 0.2, 0]} scale={[1.4, 1.4, 1]} renderOrder={2}>
        <spriteMaterial map={getGlowTexture()} color={palette.cityHaze} transparent opacity={0.35} blending={AdditiveBlending} depthWrite={false} fog={false} />
      </sprite>
      {!LIGHT_MODE && <pointLight position={[0, -cord - 0.3, 0]} color={palette.cityHaze} intensity={2.2} distance={5.5} decay={2} />}
    </group>
  )
}
