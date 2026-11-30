import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DataTexture, MirroredRepeatWrapping, Texture, Vector2, VideoTexture, type ShaderMaterial } from 'three'
import { REDUCED_MOTION } from '../../config/quality'
import { parallaxLive } from './parallaxLive'
import { loadScene, type SceneAssets } from './storyAssets'
import { IMAGE_ZOOM_MAX, IMAGE_ZOOM_MIN, LEAN_PX } from './storyMotion'

/** Crossfade between scenes, seconds. */
export const CROSSFADE_S = 1.2
/**
 * Pictures breathe between 1.0 and 1.03 (12 s each way) and lean at most 6 px with the pointer.
 * Videos are shown whole: scale 1.0, no lean, no depth displacement (the video moves by itself).
 * A tiny overshoot at the edge shows mirrored pixels, never a stretched edge.
 */
const BASE_ZOOM = IMAGE_ZOOM_MIN
const BREATH_ZOOM = IMAGE_ZOOM_MAX - IMAGE_ZOOM_MIN
const BREATH_PERIOD_S = 24
/** How long the video takes to fade in over the picture once it plays, seconds. */
const VIDEO_FADE_S = 1.0
/** With a depth map the pointer displaces the picture by 0.025 of it (near parts more); without, by LEAN_PX pixels. */
const DEPTH_STRENGTH = 0.025

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0); // a full-screen plane, no camera needed
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uImage;
  uniform sampler2D uVideo;
  uniform sampler2D uDepth;
  uniform float uHasDepth;
  uniform float uVideoMix;
  uniform float uOpacity;
  uniform float uZoom;
  uniform float uScreenAspect;
  uniform float uImageAspect;
  uniform float uVideoAspect;
  uniform vec2 uMouse;  // 0..1, y up, smoothed; (0.5, 0.5) = centre
  uniform vec2 uLean;   // uv per unit of (mouse - 0.5) when there is no depth map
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
    vec2 m = uMouse - 0.5;
    if (uHasDepth > 0.5) {
      float depth = texture2D(uDepth, cover(uv, uImageAspect)).r; // white = near
      uv += m * depth * ${DEPTH_STRENGTH};                       // near parts move more than far parts
    } else {
      uv += m * uLean;
    }
    vec3 col = texture2D(uImage, cover(uv, uImageAspect)).rgb;
    if (uVideoMix > 0.001) col = mix(col, texture2D(uVideo, cover(uv, uVideoAspect)).rgb, uVideoMix);
    gl_FragColor = vec4(col, uOpacity);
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
 * One scene as a full-screen WebGL plane. Chain: video + depth, image + depth, image alone
 * (with a small lean). The image shows first; the video fades in once it plays.
 * Reduced motion: the image only, no lean, no zoom, no video.
 */
export function StoryLayer({ id, instant = false, onSettled }: Props) {
  const [assets, setAssets] = useState<SceneAssets | null>(null)
  const [videoTex, setVideoTex] = useState<VideoTexture | null>(null)
  const fadeFrom = useRef<number | null>(null)
  const videoFrom = useRef<number | null>(null)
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
  const depthTex = useMemo(() => {
    if (!assets?.depth) return null
    const t = new Texture(assets.depth)
    t.wrapS = t.wrapT = MirroredRepeatWrapping
    t.needsUpdate = true
    return t
  }, [assets])
  useEffect(() => () => imageTex?.dispose(), [imageTex])
  useEffect(() => () => depthTex?.dispose(), [depthTex])

  // The video: start it, and show it once it really plays.
  useEffect(() => {
    const v = assets?.video
    if (!v) return
    let tex: VideoTexture | null = null
    const show = () => {
      if (tex || !v.videoWidth) return
      tex = new VideoTexture(v)
      setVideoTex(tex)
    }
    v.addEventListener('playing', show)
    if (v.readyState >= 3 && !v.paused) show()
    v.play().catch(() => undefined) // autoplay blocked: the picture simply stays
    return () => {
      v.removeEventListener('playing', show)
      v.pause()
      tex?.dispose()
      setVideoTex(null)
      videoFrom.current = null
    }
  }, [assets])

  const material = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      uImage: { value: blank },
      uVideo: { value: blank },
      uDepth: { value: blank },
      uHasDepth: { value: 0 },
      uVideoMix: { value: 0 },
      uOpacity: { value: 0 },
      uZoom: { value: 1 },
      uScreenAspect: { value: 1.6 },
      uImageAspect: { value: 1.5 },
      uVideoAspect: { value: 1.5 },
      uMouse: { value: new Vector2(0.5, 0.5) },
      uLean: { value: new Vector2(0, 0) },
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
    // A scene with a video is shown whole and still: no zoom, no lean, no depth displacement.
    const isVideoScene = !!assets.video
    u.uHasDepth!.value = depthTex && !REDUCED_MOTION && !isVideoScene ? 1 : 0
    if (depthTex) u.uDepth!.value = depthTex

    let videoMix = 0
    if (videoTex && assets.video) {
      if (videoFrom.current === null) videoFrom.current = now
      videoMix = smooth((now - videoFrom.current) / VIDEO_FADE_S)
      u.uVideo!.value = videoTex
      u.uVideoAspect!.value = assets.video.videoWidth / Math.max(1, assets.video.videoHeight)
    }
    u.uVideoMix!.value = videoMix

    if (REDUCED_MOTION || isVideoScene) {
      u.uZoom!.value = 1
      u.uMouse!.value.set(0.5, 0.5)
      u.uLean!.value.set(0, 0)
      return
    }
    // Slow breathing for pictures, 1.0 -> 1.03 and back.
    const breath = 0.5 - 0.5 * Math.cos((2 * Math.PI * now) / BREATH_PERIOD_S)
    u.uZoom!.value = BASE_ZOOM + BREATH_ZOOM * breath
    u.uMouse!.value.set(parallaxLive.x, parallaxLive.y)
    // Without a depth map the picture leans up to LEAN_PX pixels (the mouse range is 1 wide: 2 x 0.5).
    u.uLean!.value.set((2 * LEAN_PX) / Math.max(1, size.width), (2 * LEAN_PX) / Math.max(1, size.height))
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
