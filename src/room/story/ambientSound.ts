import { SILENT, type Mix } from './ambience'

/**
 * Ambient sound for the story scenes, made with the Web Audio API (no audio files, no music):
 * wind, soft water and crackling snow, all from filtered noise. It is off until the visitor turns
 * it on; every change (on, off, a new scene) is a slow fade, never a sudden sound.
 */

/** Seconds a fade takes (as a time constant: about 95% there after three of them). */
const FADE_TC = 0.7
const MASTER_LEVEL = 0.5

type Layer = { gain: GainNode; stop: () => void }

let ctx: AudioContext | null = null
let master: GainNode | null = null
let layers: { wind: Layer; water: Layer; snow: Layer } | null = null
let wantOn = false
let current: Mix = SILENT
const listeners = new Set<() => void>()

export const isAmbientOn = () => wantOn
export function subscribeAmbient(fn: () => void): () => void {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
const emit = () => listeners.forEach((fn) => fn())

function noiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02 // brown-ish: soft, no hiss
    data[i] = last * 3.5
  }
  return buffer
}

function loopingNoise(c: AudioContext, buffer: AudioBuffer): AudioBufferSourceNode {
  const src = c.createBufferSource()
  src.buffer = buffer
  src.loop = true
  src.start()
  return src
}

/** A slow oscillator that moves `target` by +-`depth` around its own value. */
function wobble(c: AudioContext, target: AudioParam, rate: number, depth: number): OscillatorNode {
  const lfo = c.createOscillator()
  const amount = c.createGain()
  lfo.frequency.value = rate
  amount.gain.value = depth
  lfo.connect(amount).connect(target)
  lfo.start()
  return lfo
}

function makeWind(c: AudioContext, out: AudioNode, noise: AudioBuffer): Layer {
  const src = loopingNoise(c, noise)
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 420
  filter.Q.value = 0.6
  const swell = c.createGain()
  swell.gain.value = 0.7
  const gain = c.createGain()
  gain.gain.value = 0
  src.connect(filter).connect(swell).connect(gain).connect(out)
  const a = wobble(c, swell.gain, 0.08, 0.3) // gusts
  const b = wobble(c, filter.frequency, 0.05, 160)
  return { gain, stop: () => [src, a, b].forEach((n) => n.stop()) }
}

function makeWater(c: AudioContext, out: AudioNode, noise: AudioBuffer): Layer {
  const gain = c.createGain()
  gain.gain.value = 0
  gain.connect(out)
  const stops: Array<() => void> = []
  // Two soft bands of noise with slow, unrelated swells make a gentle wash.
  for (const [freq, q, rate, depth] of [
    [520, 0.9, 0.17, 0.25],
    [1100, 0.7, 0.11, 0.15],
  ] as const) {
    const src = loopingNoise(c, noise)
    const band = c.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = freq
    band.Q.value = q
    const swell = c.createGain()
    swell.gain.value = 0.45
    src.connect(band).connect(swell).connect(gain)
    const lfo = wobble(c, swell.gain, rate, depth)
    stops.push(() => src.stop(), () => lfo.stop())
  }
  return { gain, stop: () => stops.forEach((s) => s()) }
}

/** Tiny soft ticks at random moments, like snow settling. Quiet, never a sudden loud sound. */
function makeSnow(c: AudioContext, out: AudioNode): Layer {
  const gain = c.createGain()
  gain.gain.value = 0
  const tone = c.createBiquadFilter()
  tone.type = 'highpass'
  tone.frequency.value = 2500
  gain.connect(tone).connect(out)

  const click = c.createBuffer(1, Math.floor(c.sampleRate * 0.03), c.sampleRate)
  const data = click.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.12))

  let timer = 0
  let stopped = false
  const tick = () => {
    if (stopped) return
    // Only while this layer is audible: no work when it is faded out.
    if (gain.gain.value > 0.01) {
      const src = c.createBufferSource()
      src.buffer = click
      src.playbackRate.value = 0.7 + Math.random() * 0.9
      const g = c.createGain()
      g.gain.value = 0.04 + Math.random() * 0.1
      src.connect(g).connect(gain)
      src.start()
    }
    timer = window.setTimeout(tick, 60 + Math.random() * 260)
  }
  tick()
  return {
    gain,
    stop: () => {
      stopped = true
      window.clearTimeout(timer)
    },
  }
}

/** Makes the audio graph and starts it. The context is returned so callers can resume it. */
function build(): AudioContext | null {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  const c = new Ctor()
  const m = c.createGain()
  m.gain.value = 0
  m.connect(c.destination)
  const noise = noiseBuffer(c, 4)
  ctx = c
  master = m
  layers = { wind: makeWind(c, m, noise), water: makeWater(c, m, noise), snow: makeSnow(c, m) }
  applyMix()
  return c
}

function fadeTo(param: AudioParam, value: number): void {
  if (!ctx) return
  param.cancelScheduledValues(ctx.currentTime)
  param.setTargetAtTime(value, ctx.currentTime, FADE_TC)
}

function applyMix(): void {
  if (!ctx || !layers || !master) return
  fadeTo(master.gain, wantOn ? MASTER_LEVEL : 0)
  fadeTo(layers.wind.gain.gain, current.wind * 0.5)
  fadeTo(layers.water.gain.gain, current.water * 0.5)
  fadeTo(layers.snow.gain.gain, current.snow)
}

/** Sets the sound of the scene on screen; it fades in from the previous one. */
export function setAmbience(mix: Mix): void {
  current = mix
  applyMix()
}

/** The visitor's choice. Call it from a click or key press: browsers only start sound after a gesture. */
export function setAmbientOn(on: boolean): void {
  wantOn = on
  if (on) {
    void (ctx ?? build())?.resume()
  }
  applyMix()
  emit()
}

/** Leaving the story: fade out, then free the audio device. The visitor's choice is kept for the next story. */
export function releaseAmbient(): void {
  if (!ctx) return
  const c = ctx
  const l = layers
  const m = master
  if (m) fadeTo(m.gain, 0)
  ctx = null
  layers = null
  master = null
  window.setTimeout(() => {
    if (l) Object.values(l).forEach((layer) => layer.stop())
    void c.close()
  }, 3000)
}

/** Brings the sound back after `releaseAmbient` if the visitor had it on. */
export function resumeAmbientIfWanted(): void {
  if (wantOn && !ctx) {
    void build()?.resume()
  }
}
