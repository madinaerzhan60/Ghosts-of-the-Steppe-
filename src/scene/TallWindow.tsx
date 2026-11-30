import { useMemo } from 'react'
import { AdditiveBlending, CanvasTexture, SRGBColorSpace } from 'three'
import { getGlowTexture } from '../opening/glowTexture'
import { palette } from '../theme/palette'
import { WINDOW } from './hallDecor'
import { HALF_WIDTH } from './layout'

let beamTexture: CanvasTexture | null = null

/** A soft vertical fade (bright at the window, gone at the floor) for the shaft of moonlight. */
function getBeamTexture(): CanvasTexture {
  if (beamTexture) return beamTexture
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, 128)
  g.addColorStop(0, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.6, 'rgba(255,255,255,0.35)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 4, 128)
  beamTexture = new CanvasTexture(c)
  beamTexture.colorSpace = SRGBColorSpace
  return beamTexture
}

/**
 * A tall, narrow window in the left wall: a wood frame with a mullion cross, panes of cold moonlit
 * night, a faint slanting shaft of moonlight and a pale pool of it on the floor. All fakes (glowing
 * planes), no real light per window.
 */
export function TallWindow({ z }: { z: number }) {
  const { width: w, height: h, bottom } = WINDOW
  const x = -HALF_WIDTH + 0.02
  const cy = bottom + h / 2
  const beam = useMemo(() => getBeamTexture(), [])
  const bar = 0.05

  return (
    <group>
      <group position={[x, cy, z]} rotation={[0, Math.PI / 2, 0]}>
        {/* The night outside */}
        <mesh>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color={palette.moon} transparent opacity={0.55} fog={false} />
        </mesh>
        {/* Frame and mullions */}
        {[
          [0, h / 2 + bar / 2, w + 2 * bar, bar],
          [0, -h / 2 - bar / 2, w + 2 * bar, bar],
          [-w / 2 - bar / 2, 0, bar, h],
          [w / 2 + bar / 2, 0, bar, h],
          [0, 0, bar * 0.6, h],
          [0, h * 0.18, w, bar * 0.6],
          [0, -h * 0.22, w, bar * 0.6],
        ].map(([bx, by, bw, bh], i) => (
          <mesh key={i} position={[bx!, by!, 0.02]}>
            <boxGeometry args={[bw!, bh!, 0.06]} />
            <meshStandardMaterial color={palette.wood} emissive={palette.wood} emissiveIntensity={0.3} roughness={0.7} />
          </mesh>
        ))}
        {/* Soft halo around the glass */}
        <mesh position={[0, 0, 0.05]} renderOrder={2}>
          <planeGeometry args={[w * 2.4, h * 1.4]} />
          <meshBasicMaterial map={getGlowTexture()} color={palette.moon} transparent opacity={0.18} blending={AdditiveBlending} depthWrite={false} fog={false} />
        </mesh>
      </group>

      {/* The shaft of moonlight, slanting down into the hall */}
      <mesh position={[x + 0.85, cy - 0.55, z]} rotation={[0, Math.PI / 2, 0.62]} renderOrder={2}>
        <planeGeometry args={[w * 1.1, h * 1.55]} />
        <meshBasicMaterial map={beam} color={palette.moon} transparent opacity={0.07} blending={AdditiveBlending} depthWrite={false} side={2} fog={false} />
      </mesh>
      {/* Its pale pool on the floor */}
      <mesh position={[x + 1.5, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[1.6, 1.0]} />
        <meshBasicMaterial map={getGlowTexture()} color={palette.moon} transparent opacity={0.14} blending={AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
    </group>
  )
}
