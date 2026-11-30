import { isAmbientOn } from './ambientSound'

/**
 * The saiga's heartbeat scene: a low, soft "lub-dub" thump for every tap, and the hooves of the herd
 * coming back, louder with each beat. Web Audio only (no files). Played only when the story's sound
 * is on; what the sound says is always shown on screen too (the glowing heart, the colours returning).
 */

let ctx: AudioContext | null = null
let out: GainNode | null = null
let hoofGain: GainNode | null = null
let hoofTimer = 0

function audio(): AudioContext | null {
  if (!isAmbientOn()) return null
  if (ctx) return ctx
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ctx = new Ctor()
  out = ctx.createGain()
  out.gain.value = 0.7
  out.connect(ctx.destination)
  return ctx
}

/** One soft low thump (a sine dropping from 70 to 42 Hz, rounded attack), at time `t`. */
function thumpAt(c: AudioContext, t: number, level: number) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(70, t)
  o.frequency.exponentialRampToValueAtTime(42, t + 0.18)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(level, t + 0.025)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
  o.connect(g).connect(out!)
  o.start(t)
  o.stop(t + 0.32)
}

/** A heartbeat: lub-dub. Call it from the tap itself (browsers start sound only after a gesture). */
export function playHeartbeat(): void {
  const c = audio()
  if (!c) return
  void c.resume()
  const t = c.currentTime + 0.01
  thumpAt(c, t, 0.5)
  thumpAt(c, t + 0.22, 0.32)
}

/** A dull hoof on dry ground: a short burst of low filtered noise. */
function hoofAt(c: AudioContext, t: number) {
  const len = Math.floor(c.sampleRate * 0.06)
  const b = c.createBuffer(1, len, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18))
  const src = c.createBufferSource()
  src.buffer = b
  const f = c.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = 420 + Math.random() * 260
  const g = c.createGain()
  g.gain.value = 0.5 + Math.random() * 0.5
  src.connect(f).connect(g).connect(hoofGain!)
  src.start(t)
}

/** The herd's hooves, 0 (silent) .. 1 (the full herd). Fades slowly to each new level. */
export function setHooves(level: number): void {
  const c = audio()
  if (!c || !out) return
  if (!hoofGain) {
    hoofGain = c.createGain()
    hoofGain.gain.value = 0
    hoofGain.connect(out)
    // A loose gallop: groups of four hooves, many animals slightly out of step.
    const gallop = () => {
      if (!ctx || !hoofGain) return
      if (hoofGain.gain.value > 0.005) {
        const t = ctx.currentTime + 0.02
        for (const dt of [0, 0.09, 0.2, 0.27]) hoofAt(ctx, t + dt + Math.random() * 0.03)
      }
      hoofTimer = window.setTimeout(gallop, 360 + Math.random() * 160)
    }
    gallop()
  }
  hoofGain.gain.setTargetAtTime(0.35 * Math.min(1, Math.max(0, level)), c.currentTime, 0.6)
}

/** Leaving the scene: the hooves fade out, then the audio device is freed. */
export function stopHeartSounds(): void {
  const c = ctx
  if (!c) return
  hoofGain?.gain.setTargetAtTime(0, c.currentTime, 0.4)
  window.clearTimeout(hoofTimer)
  ctx = null
  out = null
  hoofGain = null
  window.setTimeout(() => void c.close(), 2000)
}
