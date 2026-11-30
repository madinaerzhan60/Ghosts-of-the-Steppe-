import { useEffect, useMemo } from 'react'
import { CanvasTexture, Color, SRGBColorSpace } from 'three'
import { loadAnimals } from '../content/loadAnimals'
import { palette } from '../theme/palette'

const W = 512
const H = 256
/** Size of the plate on the pedestal, metres. */
const PLAQUE_SIZE = { width: 0.62, height: 0.31 } as const

const tone = (hex: string, k: number) => `#${new Color(hex).multiplyScalar(k).getHexString()}`

/** Draws the brass plate: brushed gold, a bevelled edge, the words engraved in dark wood brown. */
function draw(ctx: CanvasRenderingContext2D, kk: string, en: string, line: string) {
  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, tone(palette.gold, 1.12))
  g.addColorStop(0.5, tone(palette.gold, 0.86))
  g.addColorStop(1, tone(palette.gold, 1.04))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // Brushed lines
  ctx.globalAlpha = 0.07
  ctx.fillStyle = palette.wood
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1)
  ctx.globalAlpha = 1
  // Bevel
  ctx.lineWidth = 8
  ctx.strokeStyle = tone(palette.gold, 0.6)
  ctx.strokeRect(8, 8, W - 16, H - 16)
  ctx.lineWidth = 2
  ctx.strokeStyle = tone(palette.gold, 1.3)
  ctx.strokeRect(18, 18, W - 36, H - 36)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = palette.wood
  ctx.font = '76px Forum, Georgia, serif'
  ctx.fillText(kk, W / 2, 106)
  ctx.font = '30px "Golos Text", system-ui, sans-serif'
  ctx.fillText(en, W / 2, 152)
  ctx.font = '30px Forum, Georgia, serif'
  ctx.fillText(`“${line}”`, W / 2, 204)
}

/**
 * The brass plaque on the front of a pedestal: the Kazakh name big, the English name, and one short
 * line, all from animals.json. Drawn once on a canvas (redrawn when the fonts arrive).
 */
export function Plaque({ animal, position }: { animal: string; position: [number, number, number] }) {
  const info = useMemo(() => loadAnimals().find((a) => a.id === animal), [animal])
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    return t
  }, [])

  useEffect(() => {
    const plaque = info?.plaque
    const ctx = (texture.image as HTMLCanvasElement).getContext('2d')
    if (!plaque || !ctx) return
    const paint = () => {
      draw(ctx, plaque.kk, info.name.en, plaque.line.en)
      texture.needsUpdate = true
    }
    paint()
    let alive = true
    const sample = plaque.kk + info.name.en + plaque.line.en
    Promise.all([document.fonts.load('76px Forum', sample), document.fonts.load('30px "Golos Text"', sample)])
      .then(() => alive && paint())
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [info, texture])
  useEffect(() => () => texture.dispose(), [texture])

  if (!info?.plaque) return null
  return (
    <mesh position={position}>
      <planeGeometry args={[PLAQUE_SIZE.width, PLAQUE_SIZE.height]} />
      <meshStandardMaterial map={texture} color="#ffffff" emissive={palette.lamp} emissiveMap={texture} emissiveIntensity={0.3} roughness={0.35} metalness={0.6} />
    </mesh>
  )
}
