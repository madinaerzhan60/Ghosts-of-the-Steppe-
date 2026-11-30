import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BackSide, Color, SRGBColorSpace } from 'three'
import { skyColors } from '../room/skyMood'
import { palette } from '../theme/palette'

const RADIUS = 58 // inside the camera's far plane (60), behind stars, moon and ridges

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// Vertical gradient: teal glow at the horizon, violet higher, deep indigo at the top.
// Below the horizon it sinks into the shadow colour. NaN-safe (no normalize of zero).
const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uBelow;
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y / ${RADIUS.toFixed(1)}, -1.0, 1.0);
    float up = pow(clamp(h, 0.0, 1.0), 0.6);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.45, up));
    col = mix(col, uTop, smoothstep(0.4, 1.0, up));
    col = mix(col, uBelow, smoothstep(0.0, 0.25, clamp(-h, 0.0, 1.0)));
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`

/** Smallest change of mood worth rewriting the colors for. */
const MOOD_EPSILON = 1e-4

/**
 * The sky: a vertical gradient dome. Lives inside SkyDome, so it follows the camera.
 * With `live`, the colors follow its `mood` (-1 cold .. +1 warm); without it the sky is the palette's.
 */
export function SkyGradient({ live }: { live?: { mood: number } }) {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new Color(palette.skyTop) },
      uMid: { value: new Color(palette.skyMid) },
      uHorizon: { value: new Color(palette.skyHorizon) },
      uBelow: { value: new Color(palette.background) },
    }),
    [],
  )
  const drawn = useRef(NaN)
  useFrame(() => {
    if (!live || Math.abs(live.mood - drawn.current) < MOOD_EPSILON) return
    drawn.current = live.mood
    const c = skyColors(live.mood)
    // Same conversion as `new Color('#rrggbb')`, written in place (no allocation per frame).
    uniforms.uTop.value.setRGB(c.top[0], c.top[1], c.top[2], SRGBColorSpace)
    uniforms.uMid.value.setRGB(c.mid[0], c.mid[1], c.mid[2], SRGBColorSpace)
    uniforms.uHorizon.value.setRGB(c.horizon[0], c.horizon[1], c.horizon[2], SRGBColorSpace)
  })
  return (
    <mesh renderOrder={-3} frustumCulled={false}>
      <sphereGeometry args={[RADIUS, 32, 16]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={BackSide}
        depthWrite={false}
        depthTest={false}
        fog={false}
      />
    </mesh>
  )
}
