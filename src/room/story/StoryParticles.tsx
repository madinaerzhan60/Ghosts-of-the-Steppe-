import { useEffect, useRef } from 'react'
import { LIGHT_MODE, REDUCED_MOTION } from '../../config/quality'
import { palette } from '../../theme/palette'
import { seededRandom } from '../../utils/random'
import { createParticles, fireflyGlow, particleCount, stepParticles, type Kind, type Particle } from './particles'

/** Seconds for a season's particles to fade in or out. */
const FADE_S = 1.2

function draw(ctx: CanvasRenderingContext2D, ps: Particle[], kind: Kind, t: number, alpha: number) {
  for (const p of ps) {
    switch (kind) {
      case 'pollen':
        ctx.globalAlpha = alpha * 0.55
        ctx.fillStyle = palette.cityHaze
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fill()
        break
      case 'fireflies': {
        const g = fireflyGlow(p, t)
        const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6)
        halo.addColorStop(0, palette.ghost)
        halo.addColorStop(1, 'rgba(240,185,104,0)') // palette.ghost, transparent
        ctx.globalAlpha = alpha * g * 0.7
        ctx.fillStyle = halo
        ctx.fillRect(p.x - p.r * 6, p.y - p.r * 6, p.r * 12, p.r * 12)
        ctx.globalAlpha = alpha * (0.4 + 0.6 * g)
        ctx.fillStyle = palette.lamp
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 0.6, 0, 6.283)
        ctx.fill()
        break
      }
      case 'leaves':
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 1.4 + p.phase))) // tumbling
        ctx.globalAlpha = alpha * 0.75
        ctx.fillStyle = p.phase > 3.1 ? palette.city : palette.cityHaze
        ctx.beginPath()
        ctx.ellipse(0, 0, p.r * 1.6, p.r, 0, 0, 6.283)
        ctx.fill()
        ctx.restore()
        break
      case 'dust':
        ctx.globalAlpha = alpha * 0.4
        ctx.fillStyle = palette.ghost
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fill()
        break
      case 'snow':
        ctx.globalAlpha = alpha * 0.8
        ctx.fillStyle = palette.snow
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fill()
        break
    }
  }
  ctx.globalAlpha = 1
}

/**
 * Particles on a 2D canvas over the scene: pollen (spring), fireflies (summer), falling leaves
 * (autumn), snow (winter), and warm dust. At most `max` (80 for the leopard, 60 for the animal
 * stories; half of that in light mode). A season change fades the
 * old ones out, then the new ones in. Nothing is drawn with reduced motion.
 */
export function StoryParticles({ kind: wantedKind, max }: { kind: Kind | null; max: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wanted = useRef<Kind | null>(null)
  const most = useRef(max)
  useEffect(() => {
    wanted.current = wantedKind
    most.current = max
  }, [wantedKind, max])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx || REDUCED_MOTION) return
    const rand = seededRandom(97)
    let w = 1
    let h = 1
    const fit = () => {
      w = el.width = Math.max(1, el.clientWidth)
      h = el.height = Math.max(1, el.clientHeight)
    }
    fit()
    window.addEventListener('resize', fit)

    let kind: Kind | null = null
    let ps: Particle[] = []
    let alpha = 0
    let last = performance.now()
    let raf = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const want = wanted.current
      // Fade out what is showing, swap when it is gone, fade the new kind in.
      if (want !== kind) {
        alpha = Math.max(0, alpha - dt / FADE_S)
        if (alpha === 0) {
          kind = want
          ps = kind ? createParticles(kind, particleCount(LIGHT_MODE, most.current), w, h, rand) : []
        }
      } else if (kind) {
        alpha = Math.min(1, alpha + dt / FADE_S)
      }
      ctx.clearRect(0, 0, w, h)
      if (!kind || alpha === 0) return
      stepParticles(ps, kind, dt, now / 1000, w, h, rand)
      draw(ctx, ps, kind, now / 1000, alpha)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
    }
  }, [])

  if (REDUCED_MOTION) return null
  return <canvas ref={canvas} className="story__particles" aria-hidden="true" />
}
