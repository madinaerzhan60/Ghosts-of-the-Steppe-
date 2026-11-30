import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DataTexture, MirroredRepeatWrapping, Texture, type ShaderMaterial } from 'three'
import { REDUCED_MOTION } from '../../config/quality'
import { loadScene, type SceneAssets } from './storyAssets'
import { IMAGE_ZOOM_MAX, IMAGE_ZOOM_MIN } from './storyMotion'

/** Crossfade between scenes, seconds. */
export const CROSSFADE_S = 1.2
/**
 * Pictures breathe between 1.0 and 1.03 (12 s each way) and do nothing else: no lean, no parallax.
 * Scenes with a video are drawn by a plain <video> element on top (StoryVideo), so this plane keeps
 * their picture still at 1.0 underneath. A tiny overshoot at the edge shows mirrored pixels.
 */
const BASE_ZOOM = IMAGE_ZOOM_MIN
const BREATH_ZOOM = IMAGE_ZOOM_MAX - IMAGE_ZOOM_MIN
const BREATH_PERIOD_S = 24

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0); // a full-screen plane, no camera needed
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uImage;
  uniform float uOpacity;
  uniform float uZoom;
  uniform float uScreenAspect;
  uniform float uImageAspect;
  varying vec2 vUv;

  // Screen uv -> source uv, like CSS object-fit: cover.
  vec2 cover(vec2 uv, float sourceAspect) {
    vec2 r = uv - 0.5;
    if (uScreenAspect > sourceAspect) r.y *= sourceAspect / uScreenAspect;
    else r.x *= uScreenAspect / sourceAspect;
    return r + 0.5;
  }

  void main() {
    vec2 uv = (vUv - 0.5) / uZoom + 0.5;
    gl_FragColor = vec4(texture2D(uImage, cover(uv, uImageAspect)).rgb, uOpacity);
  }
`

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x))
  return c * c * (3 - 2 * c)
}

/** A 1 x 1 stand-in, so every sampler always has a texture. */
const blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
blank.needsUpdate = true

type Props = {
  id: string
  /** Layers fade in over the one below; this one is already fully there (the first scene). */
  instant?: boolean
  /** Called once when this layer has fully faded in (the layers below can go). */
  onSettled?: () => void
}

/**
 * One scene's picture as a full-screen WebGL plane that fades in over the scene below.
 * Pictures breathe 1.0 -> 1.03. Videos are not drawn here (see StoryVideo).
 * Reduced motion: no breathing.
 */
export function StoryLayer({ id, instant = false, onSettled }: Props) {
  const [assets, setAssets] = useState<SceneAssets | null>(null)
  const fadeFrom = useRef<number | null>(null)
  const settled = useRef(false)
  const settledCallback = useRef(onSettled)
  useEffect(() => {
    settledCallback.current = onSettled
  })

  useEffect(() => {
    let alive = true
    loadScene(id)
      .then((a) => alive && setAssets(a))
      .catch(() => undefined) // a missing picture leaves the scene below in place
    return () => {
      alive = false
    }
  }, [id])

  const imageTex = useMemo(() => {
    if (!assets) return null
    const t = new Texture(assets.image)
    t.wrapS = t.wrapT = MirroredRepeatWrapping
    t.needsUpdate = true
    return t
  }, [assets])
  useEffect(() => () => imageTex?.dispose(), [imageTex])

  const material = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      uImage: { value: blank },
      uOpacity: { value: 0 },
      uZoom: { value: 1 },
      uScreenAspect: { value: 1.6 },
      uImageAspect: { value: 1.5 },
    }),
    [],
  )

  useFrame(({ clock, size }) => {
    const u = material.current?.uniforms
    if (!u) return
    if (!imageTex || !assets) {
      u.uOpacity!.value = 0
      return
    }
    const now = clock.elapsedTime
    if (fadeFrom.current === null) fadeFrom.current = now
    const fade = instant ? 1 : smooth((now - fadeFrom.current) / CROSSFADE_S)
    u.uOpacity!.value = fade
    if (fade >= 1 && !settled.current) {
      settled.current = true
      settledCallback.current?.()
    }

    u.uImage!.value = imageTex
    u.uImageAspect!.value = assets.image.naturalWidth / Math.max(1, assets.image.naturalHeight)
    u.uScreenAspect!.value = size.width / Math.max(1, size.height)

    // Pictures breathe, 1.0 -> 1.03 and back. A scene with a video stays still (the video is on top).
    if (REDUCED_MOTION || assets.video) {
      u.uZoom!.value = 1
      return
    }
    const breath = 0.5 - 0.5 * Math.cos((2 * Math.PI * now) / BREATH_PERIOD_S)
    u.uZoom!.value = BASE_ZOOM + BREATH_ZOOM * breath
  })

  return (
    <mesh frustumCulled={false} renderOrder={0}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}
