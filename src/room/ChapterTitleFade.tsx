import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { AdditiveBlending, CanvasTexture, Color, SRGBColorSpace, type MeshBasicMaterial } from 'three'
import { animalColor } from '../content/animalColor'
import { FONT } from '../opening/fonts'
import { drawTextCanvas } from '../opening/textCanvas'
import { chapterLive, titleElapsed } from './chapterLive'
import { titleFrameSkippable } from './chapterTimeline'
import { LAYOUT } from './slopeShape'

type Textures = { sharp: CanvasTexture; glow: CanvasTexture; aspect: number }

function makeTextures(text: string): Textures {
  const { canvas, aspect } = drawTextCanvas(text, FONT.title, 180)
  const sharp = new CanvasTexture(canvas)
  // The glow is a blurred copy (ctx.filter is missing in some browsers: then it is just a second copy).
  const glowCanvas = document.createElement('canvas')
  glowCanvas.width = canvas.width
  glowCanvas.height = canvas.height
  const ctx = glowCanvas.getContext('2d')
  if (ctx) {
    ctx.filter = 'blur(14px)'
    ctx.drawImage(canvas, 0, 0)
  }
  const glow = new CanvasTexture(glowCanvas)
  sharp.colorSpace = glow.colorSpace = SRGBColorSpace
  return { sharp, glow, aspect }
}

/**
 * The chapter title for visitors who prefer reduced motion: the same letters in the same
 * place and color, but they only fade in and out. Nothing moves.
 */
export function ChapterTitleFade({ text }: { text: string }) {
  const [tex, setTex] = useState<Textures | null>(null)
  const sharp = useRef<MeshBasicMaterial>(null)
  const glow = useRef<MeshBasicMaterial>(null)
  const { x, y, z, width } = LAYOUT.title

  useEffect(() => {
    let cancelled = false
    let made: Textures | null = null
    const ready = document.fonts?.load(`96px ${FONT.title}`, text) ?? Promise.resolve()
    void ready
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return
        made = makeTextures(text)
        setTex(made)
      })
    return () => {
      cancelled = true
      made?.sharp.dispose()
      made?.glow.dispose()
    }
  }, [text])

  useFrame(() => {
    const fade = titleFrameSkippable(titleElapsed(), chapterLive.skipAt, true).fade
    if (sharp.current) sharp.current.opacity = fade
    if (glow.current) glow.current.opacity = fade * 0.55
  })

  if (!tex) return null
  const color = new Color(animalColor('snow-leopard'))
  const height = width / tex.aspect
  return (
    <group position={[x, y, z]} renderOrder={4}>
      <mesh scale={1.06}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial ref={glow} map={tex.glow} color={color} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} fog={false} />
      </mesh>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial ref={sharp} map={tex.sharp} color={color} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}
