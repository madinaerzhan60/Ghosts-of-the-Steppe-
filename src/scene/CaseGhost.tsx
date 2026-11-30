import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Euler, Quaternion, Vector3, type Group, type MeshBasicMaterial, type PointsMaterial } from 'three'
import { animalColor } from '../content/animalColor'
import { LIGHT_MODE, REDUCED_MOTION } from '../config/quality'
import { lanternLevel } from '../lantern/lanternStore'
import { getGlowTexture } from '../opening/glowTexture'
import { seededRandom } from '../utils/random'
import { ghostFloat, ghostOpacity } from './ghostLook'
import { HALL } from './hallTextures'
import { useHallTexture } from './useHallTexture'

type Props = {
  caseId: string
  animal: string
  /** -1 = left wall, 1 = right wall: on the right wall the picture is mirrored to face the corridor. */
  side: -1 | 1
  /** The picture fits inside this box (metres), standing on the case floor. */
  maxWidth: number
  maxHeight: number
}

const SPARKLES = LIGHT_MODE ? 8 : 16

const tmp = new Vector3()
const q = new Quaternion()
const e = new Euler()
/** The yaw (rotation about y) of a world rotation. */
const yawOf = (quat: Quaternion) => e.setFromQuaternion(quat, 'YXZ').y

/**
 * The animal's ghost inside its glass: its ghost picture (public/hall/ghost-*.webp) on a plane that
 * turns to face the visitor, with a soft additive glow over it, floating 2 cm up and down every 4 s, with
 * a soft halo and a few sparkles. Unlit case: a faint 15% presence over the stone statue. Lit: full,
 * with its glow.
 */
export function CaseGhost({ caseId, animal, side, maxWidth, maxHeight }: Props) {
  const url = HALL.ghost[animal] ?? ''
  const { texture, aspect, ready } = useHallTexture(url)
  const turn = useRef<Group>(null)
  const lift = useRef<Group>(null)
  const ghost = useRef<MeshBasicMaterial>(null)
  const glow = useRef<MeshBasicMaterial>(null)
  const halo = useRef<MeshBasicMaterial>(null)
  const sparkMat = useRef<PointsMaterial>(null)
  const color = useMemo(() => new Color(animalColor(animal)), [animal])

  // Fit the picture into the box, keeping its proportions.
  const width = Math.min(maxWidth, maxHeight * aspect)
  const height = width / aspect

  const sparks = useMemo(() => {
    const rand = seededRandom(caseId.length * 101 + 7)
    const seeds = Array.from({ length: SPARKLES }, () => ({ x: rand() - 0.5, y: rand(), z: rand() - 0.5, speed: 0.05 + rand() * 0.07, phase: rand() }))
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(SPARKLES * 3), 3))
    return { seeds, geometry: g }
  }, [caseId])

  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime
    const level = lanternLevel(caseId)
    // Turn about the vertical axis to face the camera (the picture stays upright).
    const g = turn.current
    if (g) {
      g.getWorldPosition(tmp)
      const parentYaw = g.parent ? yawOf(g.parent.getWorldQuaternion(q)) : 0
      g.rotation.y = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z) - parentYaw
    }
    if (lift.current) lift.current.position.y = ghostFloat(t, REDUCED_MOTION)
    if (ghost.current) ghost.current.opacity = ghostOpacity(level)
    if (glow.current) glow.current.opacity = 0.4 * level
    if (halo.current) halo.current.opacity = 0.45 * level
    if (sparkMat.current) sparkMat.current.opacity = 0.9 * level

    const pos = sparks.geometry.getAttribute('position') as BufferAttribute
    sparks.seeds.forEach((s, i) => {
      const rise = REDUCED_MOTION ? s.y : (s.y + t * s.speed) % 1
      pos.setXYZ(i, s.x * width * 1.1, rise * height * 1.25, s.z * 0.25)
    })
    pos.needsUpdate = true
  })

  if (!url || !ready) return null
  return (
    <group ref={turn}>
      <group ref={lift}>
        {/* Halo behind the animal */}
        <mesh position={[0, height * 0.5, -0.02]} renderOrder={3}>
          <planeGeometry args={[width * 1.7, height * 1.9]} />
          <meshBasicMaterial ref={halo} map={getGlowTexture()} color={color} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} fog={false} />
        </mesh>
        {/* The picture itself keeps the animal's own colours (normal blending, so it never washes out to white)... */}
        <mesh position={[0, height / 2, 0]} scale={[side > 0 ? -1 : 1, 1, 1]} renderOrder={4}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial ref={ghost} map={texture} transparent opacity={0.15} depthWrite={false} side={DoubleSide} fog={false} />
        </mesh>
        {/* ...and a slightly larger additive copy over it is its soft glow (lit cases only). */}
        <mesh position={[0, height / 2, 0.005]} scale={[(side > 0 ? -1 : 1) * 1.04, 1.04, 1]} renderOrder={5}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial ref={glow} map={texture} color={color} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} fog={false} />
        </mesh>
        <points geometry={sparks.geometry} renderOrder={6} frustumCulled={false}>
          <pointsMaterial
            ref={sparkMat}
            map={getGlowTexture()}
            color={color}
            size={0.05}
            sizeAttenuation
            transparent
            opacity={0}
            blending={AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </points>
      </group>
    </group>
  )
}
