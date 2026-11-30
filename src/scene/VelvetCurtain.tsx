import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { PlaneGeometry, type Mesh } from 'three'
import { REDUCED_MOTION } from '../config/quality'
import { finaleUnlocked } from '../lantern/lanternStore'
import { palette } from '../theme/palette'
import { curtainOpen, PANEL_WIDTH, panelPose } from './curtainLogic'
import { CORRIDOR } from './layout'

const HEIGHT = CORRIDOR.height - 0.12
const SEG_X = 28
const SEG_Y = 6
/** How deep the folds are, closed and gathered. */
const FOLD = { closed: 0.045, open: 0.11 }
const PLEATS = 7

/**
 * A heavy dark-red velvet curtain in two panels over the finale window, on a brass rod. The cloth is
 * folded and sways gently. When all four lanterns are lit the panels slide apart in 2 s, gathering
 * their folds, and the window's warm light pours out.
 */
export function VelvetCurtain({ z }: { z: number }) {
  const left = useRef<Mesh>(null)
  const right = useRef<Mesh>(null)
  const since = useRef<number | null>(null)

  const geometries = useMemo(() => [0, 1].map(() => new PlaneGeometry(PANEL_WIDTH, HEIGHT, SEG_X, SEG_Y)), [])
  const rest = useMemo(() => Float32Array.from(geometries[0]!.getAttribute('position').array), [geometries])
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (finaleUnlocked() && since.current === null) since.current = t
    const open = since.current === null ? 0 : curtainOpen(t - since.current)
    const pose = panelPose(open)
    const fold = FOLD.closed + (FOLD.open - FOLD.closed) * open
    const sway = REDUCED_MOTION ? 0 : 1

    geometries.forEach((g, side) => {
      const pos = g.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3]!
        const y = rest[i * 3 + 1]!
        const fromTop = (HEIGHT / 2 - y) / HEIGHT // 0 at the rod, 1 at the hem
        const pleat = Math.sin((x / PANEL_WIDTH) * Math.PI * 2 * PLEATS + side * 1.3)
        const wave = sway * 0.018 * fromTop * Math.sin(t * 0.55 + x * 1.7 + side * 2.1)
        pos.setZ(i, fold * pleat + wave)
      }
      pos.needsUpdate = true
      g.computeVertexNormals()
    })
    for (const [mesh, dir] of [
      [left.current, -1],
      [right.current, 1],
    ] as const) {
      if (!mesh) continue
      mesh.position.x = dir * pose.center
      mesh.scale.x = pose.scaleX
    }
  })

  const y = HEIGHT / 2
  return (
    <group position={[0, 0, z]}>
      {/* The brass rod */}
      <mesh position={[0, HEIGHT + 0.04, 0.02]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, CORRIDOR.width - 0.1, 12]} />
        <meshStandardMaterial color={palette.gold} emissive={palette.gold} emissiveIntensity={0.3} roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh ref={left} geometry={geometries[0]} position={[-PANEL_WIDTH / 2, y, 0]}>
        <meshStandardMaterial color={palette.velvet} emissive={palette.velvet} emissiveIntensity={0.35} roughness={0.92} side={2} />
      </mesh>
      <mesh ref={right} geometry={geometries[1]} position={[PANEL_WIDTH / 2, y, 0]}>
        <meshStandardMaterial color={palette.velvet} emissive={palette.velvet} emissiveIntensity={0.35} roughness={0.92} side={2} />
      </mesh>
    </group>
  )
}
