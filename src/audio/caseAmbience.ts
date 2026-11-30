// The museum comes alive: once a case is lit, its animal's home is heard softly near it.
// Made with the Web Audio API (no audio files), on the hall's own audio graph (ambience.ts), so it
// follows "sound on" and the mute button. Everything fades slowly; nothing is ever sudden or loud.
// Purely decorative: no information is carried by these sounds alone.

import { hallAudio } from './ambience.ts' // with extension: the tests run it in Node

export type CaseSound = 'reeds' | 'mountainWind' | 'birds' | 'waves'

/** Which sound each animal's case makes. */
export const SOUND_BY_ANIMAL: Readonly<Record<string, CaseSound>> = {
  'turan-tiger': 'reeds',
  'snow-leopard': 'mountainWind',
  saiga: 'birds',
  'caspian-seal': 'waves',
}

/** Full level right beside the case, silent this far away (metres). */
export const NEAR = 2.5
export const FAR = 9
/** Loudest any case sound gets (the master is about 0.9): soft, under Üki and the wind. */
export const CASE_LEVEL = 0.22

/** 0..1: how loud a case sound is at `distance` metres from the visitor. Smooth, 1 when near, 0 when far. */
export function nearGain(distance: number): number {
  if (!Number.isFinite(distance)) return 0
  const k = Math.min(1, Math.max(0, (FAR - distance) / (FAR - NEAR)))
  return k * k * (3 - 2 * k)
}

type Layer = { gain: GainNode }

let layers: Partial<Record<string, Layer>> = {}
let built: AudioContext | null = null
let noise: AudioBuffer | null = null
let paused = false

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise) return noise
  const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    d[i] = last * 3.5
  }
  noise = b
  return b
}

function lfo(ctx: AudioContext, param: AudioParam, rate: number, depth: number) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.frequency.value = rate
  g.gain.value = depth
  o.connect(g).connect(param)
  o.start()
}

function filteredNoise(ctx: AudioContext, out: AudioNode, type: BiquadFilterType, freq: number, q: number, level: number): GainNode {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  src.loop = true
  src.loopStart = Math.random() * 3 // each layer starts at a different place in the loop
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.value = level
  src.connect(f).connect(g).connect(out)
  src.start(0, src.loopStart)
  return g
}

function makeSound(ctx: AudioContext, out: AudioNode, kind: CaseSound): void {
  switch (kind) {
    case 'reeds': {
      // Rustling reeds: a bright, quick swish over a low breeze.
      const rustle = filteredNoise(ctx, out, 'bandpass', 1900, 1.1, 0.5)
      lfo(ctx, rustle.gain, 0.33, 0.25)
      lfo(ctx, rustle.gain, 0.9, 0.12)
      filteredNoise(ctx, out, 'lowpass', 300, 0.5, 0.35)
      return
    }
    case 'mountainWind': {
      const wind = filteredNoise(ctx, out, 'lowpass', 380, 0.6, 0.7)
      lfo(ctx, wind.gain, 0.06, 0.35)
      const whistle = filteredNoise(ctx, out, 'bandpass', 950, 9, 0.25)
      lfo(ctx, whistle.gain, 0.045, 0.2)
      return
    }
    case 'waves': {
      // A slow swell and draw-back, every ~8 s.
      const sea = filteredNoise(ctx, out, 'lowpass', 650, 0.5, 0.45)
      lfo(ctx, sea.gain, 0.12, 0.4)
      filteredNoise(ctx, out, 'bandpass', 2400, 0.7, 0.06)
      return
    }
    case 'birds': {
      filteredNoise(ctx, out, 'bandpass', 700, 0.5, 0.18) // grass in the wind
      const chirp = () => {
        if (built !== ctx) return
        const notes = 2 + Math.floor(Math.random() * 3)
        const base = 2600 + Math.random() * 1600
        let t = ctx.currentTime + 0.02
        for (let i = 0; i < notes; i++) {
          const o = ctx.createOscillator()
          const g = ctx.createGain()
          o.type = 'sine'
          o.frequency.setValueAtTime(base * (1 + 0.08 * i), t)
          o.frequency.exponentialRampToValueAtTime(base * (1.25 + 0.05 * i), t + 0.09)
          g.gain.setValueAtTime(0, t)
          g.gain.linearRampToValueAtTime(0.08, t + 0.02) // soft attack: never a click
          g.gain.linearRampToValueAtTime(0, t + 0.11)
          o.connect(g).connect(out)
          o.start(t)
          o.stop(t + 0.14)
          t += 0.16 + Math.random() * 0.08
        }
        window.setTimeout(chirp, 1500 + Math.random() * 2800)
      }
      window.setTimeout(chirp, 800)
    }
  }
}

/** Makes (once) the sound of one lit case, starting silent. Needs the hall's audio to be on. */
function layerFor(caseId: string, animal: string): Layer | null {
  const audio = hallAudio()
  const kind = SOUND_BY_ANIMAL[animal]
  if (!audio || !kind) return null
  if (built !== audio.ctx) {
    built = audio.ctx
    layers = {}
  }
  const hit = layers[caseId]
  if (hit) return hit
  const gain = audio.ctx.createGain()
  gain.gain.value = 0
  gain.connect(audio.master)
  makeSound(audio.ctx, gain, kind)
  const layer = { gain }
  layers[caseId] = layer
  return layer
}

/** While a story covers the hall, every case sound fades out (the story has its own). */
export function setCaseSoundsPaused(value: boolean): void {
  paused = value
  const audio = hallAudio()
  if (!audio) return
  for (const l of Object.values(layers)) l?.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.8)
}

/**
 * Called a few times a second by the hall: each lit case is heard by how near the visitor is.
 * Unlit cases make no sound (and cost nothing).
 */
export function updateCaseSounds(cases: readonly { id: string; animal: string; lit: boolean; distance: number }[]): void {
  const audio = hallAudio()
  if (!audio || paused) return
  for (const c of cases) {
    if (!c.lit) continue
    const layer = layerFor(c.id, c.animal)
    layer?.gain.gain.setTargetAtTime(CASE_LEVEL * nearGain(c.distance), audio.ctx.currentTime, 0.8)
  }
}
