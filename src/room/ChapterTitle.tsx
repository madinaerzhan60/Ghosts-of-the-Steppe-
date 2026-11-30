import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AdditiveBlending, Color, type ShaderMaterial } from 'three'
import { TITLE_POINTS } from '../config/quality'
import { animalColor } from '../content/animalColor'
import { FONT } from '../opening/fonts'
import { drawTextCanvas } from '../opening/textCanvas'
import { seededRandom } from '../utils/random'
import { chapterLive, titleElapsed } from './chapterLive'
import { titleFrameSkippable } from './chapterTimeline'
import { LAYOUT } from './slopeShape'

type Points = { target: Float32Array; start: Float32Array; rnd: Float32Array }

/** Point clouds per title text: the four seasons are sampled once, then reused. */
const cache = new Map<string, Points>()

/** Samples points inside the letters (same technique as the opening's title, own copy). */
function samplePoints(text: string, width: number): Points {
  const hit = cache.get(text)
  if (hit) return hit
  const { canvas } = drawTextCanvas(text, FONT.title, 180)
  const ctx = canvas.getContext('2d')
  const empty: Points = { target: new Float32Array(0), start: new Float32Array(0), rnd: new Float32Array(0) }
  if (!ctx) return empty
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const scale = width / canvas.width
  const cand: number[] = []
  const step = 2
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      if (img[(y * canvas.width + x) * 4 + 3]! > 140) cand.push(x, y)
    }
  }
  const total = cand.length / 2
  if (total === 0) return empty
  const rand = seededRandom(text.length * 977 + 13)
  const n = Math.min(TITLE_POINTS, total)
  const target = new Float32Array(n * 3)
  const start = new Float32Array(n * 3)
  const rnd = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const k = Math.floor(rand() * total)
    const px = cand[k * 2]! + rand() * step
    const py = cand[k * 2 + 1]! + rand() * step
    target[i * 3] = (px - canvas.width / 2) * scale
    target[i * 3 + 1] = (canvas.height / 2 - py) * scale
    target[i * 3 + 2] = (rand() - 0.5) * 0.04
    // Start as a wide, soft cloud below the title; the particles rise into the letters.
    start[i * 3] = target[i * 3]! * 1.6 + (rand() - 0.5) * 6
    start[i * 3 + 1] = -2.5 + (rand() - 0.5) * 3
    start[i * 3 + 2] = (rand() - 0.5) * 6
    rnd[i] = rand()
  }
  const out = { target, start, rnd }
  cache.set(text, out)
  return out
}

const vertexShader = /* glsl */ `
  attribute vec3 aStart;
  attribute float aRand;
  uniform float uTime;
  uniform float uGather;
  uniform float uDissolve;
  uniform float uSize;
  uniform float uScale;
  varying float vAlpha;

  void main() {
    float delay = aRand * 0.45;
    float g = smoothstep(delay, delay + 0.55, clamp(uGather, 0.0, 1.0));
    float ph = aRand * 37.0;
    vec3 drift = aStart + 0.25 * vec3(sin(uTime * 0.21 + ph), 0.3 * sin(uTime * 0.17 + ph * 1.3), cos(uTime * 0.19 + ph));
    vec3 p = mix(drift, position, g);
    p.y += sin(g * 3.14159) * 0.35 * (aRand - 0.3); // a soft swirl on the way up
    float d = clamp(uDissolve, 0.0, 1.0);
    p += d * vec3(0.4 * sin(ph), 0.5 + 0.6 * aRand, 0.3 * cos(ph)); // drift up and apart while fading
    p += 0.004 * vec3(sin(uTime * 1.7 + ph), sin(uTime * 2.1 + ph), 0.0);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uSize * (0.7 + 0.6 * aRand) * uScale / max(-mv.z, 0.05), 0.0, 28.0);
    float twinkle = 0.85 + 0.15 * sin(uTime * 2.4 + ph);
    vAlpha = clamp((0.04 + 0.75 * g) * twinkle * (1.0 - d), 0.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - vec2(0.5));
    float a = clamp((1.0 - smoothstep(0.1, 0.5, r)) * vAlpha, 0.0, 1.0);
    if (a < 0.003) discard;
    gl_FragColor = vec4(clamp(uColor * 1.25, 0.0, 4.0), a);
  }
`

/**
 * The chapter title (SPRING ... WINTER) as glowing particles in the leopard's icy color:
 * they rise out of a soft cloud, form the letters, hold, then drift apart and fade.
 * Reads the title clock from `chapterLive`; the director removes it when the title is over.
 */
export function ChapterTitle({ text }: { text: string }) {
  const material = useRef<ShaderMaterial>(null)
  const [points, setPoints] = useState<Points | null>(null)
  const { x, y, z, width } = LAYOUT.title

  // Canvas text needs Forum loaded first; never block the story if it fails.
  useEffect(() => {
    let cancelled = false
    const ready = document.fonts?.load(`96px ${FONT.title}`, text) ?? Promise.resolve()
    void ready
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) setPoints(samplePoints(text, width))
      })
    return () => {
      cancelled = true
    }
  }, [text, width])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uGather: { value: 0 },
      uDissolve: { value: 0 },
      uSize: { value: 0.03 },
      uScale: { value: 400 },
      uColor: { value: new Color(animalColor('snow-leopard')) },
    }),
    [],
  )

  useFrame((state) => {
    const u = material.current?.uniforms
    if (!u) return
    const f = titleFrameSkippable(titleElapsed(), chapterLive.skipAt, false)
    u.uTime.value = state.clock.elapsedTime
    u.uGather.value = f.gather
    u.uDissolve.value = f.dissolve
    u.uScale.value = state.size.height * state.gl.getPixelRatio() * 0.5
  })

  if (!points || points.rnd.length === 0) return null
  return (
    <points position={[x, y, z]} frustumCulled={false} renderOrder={4}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points.target, 3]} />
        <bufferAttribute attach="attributes-aStart" args={[points.start, 3]} />
        <bufferAttribute attach="attributes-aRand" args={[points.rnd, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        fog={false}
      />
    </points>
  )
}
