import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  Color,
  ExtrudeGeometry,
  MathUtils,
  Path,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
  type MeshBasicMaterial,
  type PointLight,
  type Texture,
} from 'three'
import { finaleUnlocked } from '../lantern/lanternStore'
import { getGlowTexture } from '../opening/glowTexture'
import { palette } from '../theme/palette'
import { surfaces } from '../theme/surfaces'
import { DoorwayFloorGlow } from './DoorwayFloorGlow'
import { CORRIDOR } from './layout'

/** The finale's picture, shown inside the window once it opens. */
export const FINALE_IMAGE = '/story/finale/finale.webp'

const W = 3.2 // glass width, metres
const H = 3.2 // glass height up to the top of the arch
const SILL = 0.45 // height of the sill above the floor
const FRAME = 0.2 // stone frame around the glass
const FRAME_DEPTH = 0.16
/** How quickly the window opens: it takes a few seconds, never a flash. */
const OPEN_RATE = 0.9

/** An arch: a rectangle topped with a half circle. x from -w/2 to w/2, y from y0 up to y0 + h. */
function archPath<T extends Path>(target: T, w: number, h: number, y0: number): T {
  const r = w / 2
  target.moveTo(-r, y0)
  target.lineTo(r, y0)
  target.lineTo(r, y0 + h - r)
  target.absarc(0, y0 + h - r, r, 0, Math.PI, false)
  target.lineTo(-r, y0)
  return target
}

const dark = new Color(palette.background)
const picture = new Color(1, 1, 1).multiplyScalar(0.92)
const amber = new Color(palette.ghost)

/**
 * The big arched window at the end of the hall. It stays dark until all four lanterns are lit,
 * then slowly opens: the glass fills with the finale's picture and warm light spills into the hall.
 */
export function FinaleWindow() {
  const z = -CORRIDOR.length
  const open = useRef(0)
  const glass = useRef<MeshBasicMaterial>(null)
  const halo = useRef<MeshBasicMaterial>(null)
  const light = useRef<PointLight>(null)
  const texture = useRef<Texture | null>(null)

  const glassGeometry = useMemo(() => {
    const g = new ShapeGeometry(archPath(new Shape(), W, H, 0), 24)
    // The picture is cropped to the window's shape: u across the width, v up the height.
    const pos = g.getAttribute('position')
    const uv = g.getAttribute('uv')
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H)
    return g
  }, [])
  const frameGeometry = useMemo(() => {
    const outer = archPath(new Shape(), W + 2 * FRAME, H + 2 * FRAME, -FRAME)
    outer.holes.push(archPath(new Path(), W, H, 0))
    return new ExtrudeGeometry(outer, { depth: FRAME_DEPTH, bevelEnabled: false, curveSegments: 24 })
  }, [])
  useEffect(
    () => () => {
      glassGeometry.dispose()
      frameGeometry.dispose()
    },
    [glassGeometry, frameGeometry],
  )

  // The picture is only fetched once the window can open.
  const loading = useRef(false)

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const unlocked = finaleUnlocked()
    open.current = MathUtils.damp(open.current, unlocked ? 1 : 0, OPEN_RATE, delta)
    const k = MathUtils.smoothstep(open.current, 0, 1)

    if (unlocked && !loading.current) {
      loading.current = true
      new TextureLoader().load(
        FINALE_IMAGE,
        (t) => {
          // The picture is cropped to the window's width: the image is wider than it is tall.
          const imageAspect = t.image.width / t.image.height
          const scale = Math.min(1, W / H / imageAspect)
          t.colorSpace = SRGBColorSpace
          t.repeat.set(scale, 1)
          t.offset.set((1 - scale) / 2, 0)
          texture.current = t
          if (glass.current) {
            glass.current.map = t
            glass.current.needsUpdate = true
          }
        },
        undefined,
        () => undefined, // no picture: the glass simply glows amber
      )
    }

    if (glass.current) glass.current.color.copy(dark).lerp(texture.current ? picture : amber, k)
    if (halo.current) halo.current.opacity = 0.5 * k
    if (light.current) light.current.intensity = 6 * k
  })

  return (
    <group position={[0, SILL, z]}>
      <mesh geometry={frameGeometry} position={[0, 0, 0.01]}>
        <meshStandardMaterial color={surfaces.pedestal} emissive={surfaces.pedestal} emissiveIntensity={0.35} roughness={0.85} />
      </mesh>
      {/* fog={false}: the window stays readable at the far end of the hall */}
      <mesh geometry={glassGeometry} position={[0, 0, 0.02 + FRAME_DEPTH * 0.5]}>
        <meshBasicMaterial ref={glass} color={palette.background} fog={false} />
      </mesh>
      {/* Soft glow around the open window */}
      <mesh position={[0, H / 2, 0.2 + FRAME_DEPTH]} renderOrder={2}>
        <planeGeometry args={[W * 2.2, H * 1.7]} />
        <meshBasicMaterial
          ref={halo}
          map={getGlowTexture()}
          color={palette.ghost}
          transparent
          opacity={0}
          blending={AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      <pointLight ref={light} position={[0, H / 2, 1.8]} color={palette.ghost} intensity={0} distance={10} decay={2} />
      <group position={[0, -SILL, -z]}>
        <DoorwayFloorGlow open={open} />
      </group>
    </group>
  )
}
