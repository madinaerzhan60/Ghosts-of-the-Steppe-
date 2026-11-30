import type { Season } from './storyScenes.ts'

/** Ambient particles for the 2D story scenes. Pure: no canvas, no clock. */
export type Kind = 'pollen' | 'fireflies' | 'leaves' | 'snow' | 'dust'

export const KIND_BY_SEASON: Record<Season, Kind> = {
  spring: 'pollen',
  summer: 'fireflies',
  autumn: 'leaves',
  winter: 'snow',
}

/** Never more than this many particles on screen (half of it in light mode). */
export const MAX_PARTICLES = 80

export type Particle = {
  x: number
  y: number
  /** Pixels per second. */
  vx: number
  vy: number
  /** Radius, pixels. */
  r: number
  phase: number
  /** Rotation of a leaf, radians. */
  angle: number
  spin: number
}

/** How many to draw: `max` (at most 80), half of it in light mode. */
export function particleCount(light: boolean, max: number = MAX_PARTICLES): number {
  const m = Math.max(0, Math.min(MAX_PARTICLES, Number.isFinite(max) ? max : MAX_PARTICLES))
  return light ? Math.floor(m / 2) : Math.floor(m)
}

function spawn(kind: Kind, w: number, h: number, rand: () => number, anywhere: boolean): Particle {
  const base = { phase: rand() * 6.283, angle: rand() * 6.283, spin: (rand() - 0.5) * 1.6 }
  switch (kind) {
    case 'pollen': // tiny motes rising slowly on a warm breeze
      return { ...base, x: rand() * w, y: anywhere ? rand() * h : h + 10, vx: 6 + rand() * 10, vy: -(6 + rand() * 12), r: 1 + rand() * 1.8 }
    case 'dust': // warm motes floating slowly across the picture
      return { ...base, x: rand() * w, y: rand() * h, vx: 5 + rand() * 9, vy: (rand() - 0.5) * 6, r: 1.4 + rand() * 2.2 }
    case 'fireflies': // wander, then pulse
      return { ...base, x: rand() * w, y: h * (0.35 + rand() * 0.6), vx: (rand() - 0.5) * 14, vy: (rand() - 0.5) * 10, r: 1.6 + rand() * 1.8 }
    case 'leaves': // fall, swaying
      return { ...base, x: rand() * w * 1.2 - w * 0.1, y: anywhere ? rand() * h : -12, vx: 8 + rand() * 16, vy: 22 + rand() * 26, r: 3 + rand() * 3 }
    case 'snow':
      return { ...base, x: rand() * w, y: anywhere ? rand() * h : -6, vx: -4 + rand() * 8, vy: 18 + rand() * 30, r: 1 + rand() * 2.2 }
  }
}

export function createParticles(kind: Kind, count: number, w: number, h: number, rand: () => number): Particle[] {
  const n = Math.max(0, Math.min(MAX_PARTICLES, Math.floor(count)))
  return Array.from({ length: n }, () => spawn(kind, w, h, rand, true))
}

/** Moves every particle by `dt` seconds (clamped); particles that leave the screen come back at the entry edge. */
export function stepParticles(ps: Particle[], kind: Kind, dt: number, t: number, w: number, h: number, rand: () => number): void {
  const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i]!
    const sway = kind === 'leaves' ? Math.sin(t * 1.1 + p.phase) * 18 : kind === 'snow' ? Math.sin(t * 0.7 + p.phase) * 8 : kind === 'pollen' ? Math.sin(t * 0.5 + p.phase) * 6 : kind === 'dust' ? Math.sin(t * 0.4 + p.phase) * 5 : 0
    p.x += (p.vx + sway) * d
    p.y += p.vy * d
    p.angle += p.spin * d
    if (kind === 'fireflies') {
      // A slow random walk: nudge the heading now and then.
      p.vx += (rand() - 0.5) * 20 * d
      p.vy += (rand() - 0.5) * 16 * d
      p.vx = Math.max(-16, Math.min(16, p.vx))
      p.vy = Math.max(-12, Math.min(12, p.vy))
      if (p.x < 0 || p.x > w) p.vx = -p.vx
      if (p.y < h * 0.3 || p.y > h) p.vy = -p.vy
      p.x = Math.max(0, Math.min(w, p.x))
      p.y = Math.max(h * 0.3 - 1, Math.min(h + 1, p.y))
      continue
    }
    if (p.y > h + 14 || p.y < -14 || p.x > w + 14 || p.x < -14) ps[i] = spawn(kind, w, h, rand, false)
  }
}

/** 0..1 glow of a firefly at time `t`. */
export const fireflyGlow = (p: Particle, t: number) => 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.3 + p.phase * 3)) ** 2
