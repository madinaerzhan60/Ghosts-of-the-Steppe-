import { AdditiveBlending } from 'three'
import { getGlowTexture } from '../opening/glowTexture'
import { palette } from '../theme/palette'
import { PAINTING, type Painting as PaintingDef } from './hallDecor'
import { useHallTexture } from './useHallTexture'

/**
 * One of the animal's story pictures in a gold frame on the wall: a simple box frame, the picture on
 * a plane inside it, a small brass picture light on top and the soft warm glow it throws down over the
 * picture (a glow quad, not a real light: 60 FPS).
 */
export function Painting({ def }: { def: PaintingDef }) {
  const { texture } = useHallTexture(def.url)
  const { width: w, height: h, frame: f, depth: d } = PAINTING
  // Faces the corridor: the left wall (-x) faces +x, the right wall faces -x.
  const yaw = def.side < 0 ? Math.PI / 2 : -Math.PI / 2

  return (
    <group position={[def.x, def.y, def.z]} rotation={[0, yaw, 0]}>
      {/* The frame: four gold bars */}
      {[
        [0, h / 2 + f / 2, w + 2 * f, f],
        [0, -h / 2 - f / 2, w + 2 * f, f],
        [-w / 2 - f / 2, 0, f, h],
        [w / 2 + f / 2, 0, f, h],
      ].map(([x, y, bw, bh], i) => (
        <mesh key={i} position={[x!, y!, d / 2]}>
          <boxGeometry args={[bw!, bh!, d]} />
          <meshStandardMaterial color={palette.gold} emissive={palette.gold} emissiveIntensity={0.28} roughness={0.35} metalness={0.85} />
        </mesh>
      ))}
      {/* The picture, a little self-lit so it reads in the warm night */}
      <mesh position={[0, 0, d * 0.35]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={texture} color="#ffffff" emissive={palette.lamp} emissiveMap={texture} emissiveIntensity={0.42} roughness={0.85} />
      </mesh>
      {/* The brass picture light above the frame */}
      <mesh position={[0, h / 2 + f + 0.06, 0.12]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, w * 0.55, 10]} />
        <meshStandardMaterial color={palette.gold} emissive={palette.lamp} emissiveIntensity={0.6} roughness={0.3} metalness={0.8} />
      </mesh>
      {/* Its warm pool of light, strongest at the top of the picture */}
      <mesh position={[0, h * 0.28, d + 0.02]} renderOrder={2}>
        <planeGeometry args={[w * 1.6, h * 1.5]} />
        <meshBasicMaterial map={getGlowTexture()} color={palette.lamp} transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
    </group>
  )
}
