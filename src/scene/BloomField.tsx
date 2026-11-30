import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three'
import { fieldDone, growth, type Sprout } from './bloomLayout'
import { getCardGeometry, getFlowerTexture, getGrassTexture } from './bloomTextures'

type Props = {
  sprouts: readonly Sprout[]
  /** Growing starts the first frame this is true (and never goes back). */
  active: boolean
  /** Three colours each, picked by a sprout's `tint`. */
  grassColors: readonly string[]
  flowerColors: readonly string[]
}

/** Full height of a card, metres. */
const SIZE = { grass: 0.22, flower: 0.17 } as const

const m = new Matrix4()
const q = new Quaternion()
const up = new Vector3(0, 1, 0)
const s = new Vector3()
const p = new Vector3()

/**
 * Instanced grass and wildflower cards on the floor (one draw call each). They grow out of the floor
 * when `active` turns on, each after its own delay, then stay. Nothing is updated once all are grown.
 */
export function BloomField({ sprouts, active, grassColors, flowerColors }: Props) {
  const grassMesh = useRef<InstancedMesh>(null)
  const flowerMesh = useRef<InstancedMesh>(null)
  const started = useRef<number | null>(null)
  const finished = useRef(false)
  const groups = useMemo(
    () => ({ grass: sprouts.filter((x) => x.kind === 'grass'), flower: sprouts.filter((x) => x.kind === 'flower') }),
    [sprouts],
  )
  const done = useMemo(() => fieldDone(sprouts), [sprouts])

  const place = (mesh: InstancedMesh | null, list: readonly Sprout[], size: number, elapsed: number) => {
    if (!mesh) return
    list.forEach((sp, i) => {
      const g = elapsed < 0 ? 0 : growth(elapsed, sp.delay)
      const h = Math.max(1e-4, size * sp.scale * g)
      s.set(h * (0.55 + 0.45 * g), h, h * (0.55 + 0.45 * g))
      q.setFromAxisAngle(up, sp.yaw)
      p.set(sp.x, 0, sp.z)
      mesh.setMatrixAt(i, m.compose(p, q, s))
    })
    mesh.instanceMatrix.needsUpdate = true
  }

  // Colours once, and every card flat (not grown) to start with.
  useLayoutEffect(() => {
    const c = new Color()
    groups.grass.forEach((sp, i) => grassMesh.current?.setColorAt(i, c.set(grassColors[sp.tint % grassColors.length]!)))
    groups.flower.forEach((sp, i) => flowerMesh.current?.setColorAt(i, c.set(flowerColors[sp.tint % flowerColors.length]!)))
    if (grassMesh.current?.instanceColor) grassMesh.current.instanceColor.needsUpdate = true
    if (flowerMesh.current?.instanceColor) flowerMesh.current.instanceColor.needsUpdate = true
    place(grassMesh.current, groups.grass, SIZE.grass, -1)
    place(flowerMesh.current, groups.flower, SIZE.flower, -1)
  }, [groups, grassColors, flowerColors])

  useFrame(({ clock }) => {
    if (!active || finished.current) return
    if (started.current === null) started.current = clock.elapsedTime
    const elapsed = clock.elapsedTime - started.current
    place(grassMesh.current, groups.grass, SIZE.grass, elapsed)
    place(flowerMesh.current, groups.flower, SIZE.flower, elapsed)
    if (elapsed > done) finished.current = true
  })

  const geometry = getCardGeometry()
  return (
    <group>
      {groups.grass.length > 0 && (
        <instancedMesh ref={grassMesh} args={[geometry, undefined, groups.grass.length]} frustumCulled={false}>
          <meshBasicMaterial map={getGrassTexture()} alphaTest={0.4} side={DoubleSide} />
        </instancedMesh>
      )}
      {groups.flower.length > 0 && (
        <instancedMesh ref={flowerMesh} args={[geometry, undefined, groups.flower.length]} frustumCulled={false}>
          <meshBasicMaterial map={getFlowerTexture()} alphaTest={0.4} side={DoubleSide} />
        </instancedMesh>
      )}
    </group>
  )
}
