// Üki's live motion: turns "where to be" and "what is happening" into a pose for every part of the rig.
// No DOM here (see ukiRig for that): all state lives in one plain object, stepped once per frame.

import { createBlinker, stepBlinker, type Blinker } from './motion/blink.ts'
import { featherAngle, flapAngles, flapWave, wingPose, type FlapMode, type WingPose } from './motion/flap.ts'
import {
  bankAngle,
  cubicPoint,
  easeFlight,
  flightCurve,
  flightDuration,
  flightMode,
  curveLength,
  type Curve,
  type Vec,
} from './motion/flight.ts'
import { clamp, damp, pendulumStep, springStep, type Pendulum, type Spring } from './motion/spring.ts'
import { OWL_W } from './ukiLayout.ts'
import type { Target } from './ukiLayout.ts'
import { TAIL_FEATHERS } from './ukiShapes.ts'

/** Feather tips along the trailing edge of a wing (5-6). */
export const PRIMARY_COUNT = 6
const DEG = 180 / Math.PI

type Flight = {
  curve: Curve
  t: number
  duration: number
  fromK: number
  toK: number
  fromAlpha: number
  toAlpha: number
}

export type Animator = {
  time: number
  /** Where the centre of the drawing is, px (before the idle drift). */
  x: number
  y: number
  k: number
  alpha: number
  alphaGoal: number
  target: Target | null
  /** Key of the place Üki has settled at (flight finished). */
  settledKey: string | null
  flight: Flight | null
  /** Reduced motion: fading out before jumping to the new place. */
  fading: Target | null
  flightProgress: number
  wing: WingPose
  phase: number
  happy: number
  /** Seconds left of the happy ^ ^ eyes (0.6 s after a click or an animal waking up). */
  smileT: number
  /** Seconds left of the curious head tilt (the visitor has been quiet for a while). */
  wonderT: number
  // measured motion of the drawn position (px/s, px/s²)
  drawnX: number
  drawnY: number
  vx: number
  vy: number
  ax: number
  bank: Spring
  headRot: Spring
  headX: Spring
  pupilX: Spring
  pupilY: Spring
  earL: Spring
  earR: Spring
  tail: Spring[]
  lantern: Pendulum
  blinker: Blinker
  bobVel: number
  lastFloat: number
}

/** Everything the rig needs for one frame. Angles in degrees, lengths in drawing units. */
export type Pose = {
  x: number
  y: number
  k: number
  rot: number
  alpha: number
  float: number
  bodyScale: number
  headRot: number
  headX: number
  headY: number
  earL: number
  earR: number
  wingInner: number
  wingOuter: number
  feathers: number[]
  tail: number[]
  pupilX: number
  pupilY: number
  lid: number
  /** 0 = eyes open, 1 = happy ^ ^ eyes. */
  smile: number
  lantern: number
  flame: number
  chestGlow: number
}

export type Input = {
  /** Pixels per drawing unit at welcome size. */
  unit: number
  /** Where Üki is looking, px, or null for "nowhere in particular". */
  look: Vec | null
  /** Side of the case that is being looked at / woke up: -1, 0 (none), 1. */
  attention: -1 | 0 | 1
  speaking: boolean
  reduced: boolean
}

const spring = (x = 0): Spring => ({ x, v: 0 })

export function createAnimator(start: { x: number; y: number; k: number; alpha: number }, rand: () => number = Math.random): Animator {
  return {
    time: 0,
    x: start.x,
    y: start.y,
    k: start.k,
    alpha: start.alpha,
    alphaGoal: start.alpha,
    target: null,
    settledKey: null,
    flight: null,
    fading: null,
    flightProgress: 0,
    wing: wingPose('hover'),
    phase: 0,
    happy: 0,
    smileT: 0,
    wonderT: 0,
    drawnX: start.x,
    drawnY: start.y,
    vx: 0,
    vy: 0,
    ax: 0,
    bank: spring(),
    headRot: spring(),
    headX: spring(),
    pupilX: spring(),
    pupilY: spring(),
    earL: spring(),
    earR: spring(),
    tail: TAIL_FEATHERS.map(() => spring()),
    lantern: { a: 0, w: 0 },
    blinker: createBlinker(rand),
    bobVel: 0,
    lastFloat: 0,
  }
}

/** Start flying to a new target (or fade there with reduced motion). Same key = no-op. */
export function goTo(a: Animator, target: Target, reduced: boolean): void {
  if (a.target && a.target.key === target.key) {
    a.target = target // keep the numbers fresh (the screen may have been resized)
    if (!a.flight && !a.fading) {
      a.x = target.x
      a.y = target.y
      a.k = target.k
    }
    return
  }
  a.target = target
  a.settledKey = null
  if (reduced) {
    a.flight = null
    a.fading = target
    a.alphaGoal = 0
    return
  }
  const from = { x: a.x, y: a.y }
  const curve = flightCurve(from, target)
  a.flight = {
    curve,
    t: 0,
    duration: flightDuration(curveLength(curve)),
    fromK: a.k,
    toK: target.k,
    fromAlpha: a.alpha,
    toAlpha: target.alpha,
  }
  a.fading = null
}

/** The visitor clicked Üki: a happy flap and a little hop. */
export function poke(a: Animator): void {
  a.happy = 1.4
  smile(a)
}

/** How long Üki's curious head tilt lasts, seconds. */
export const WONDER_S = 2.4
/** How far he tilts his head when he wonders, degrees. */
export const WONDER_TILT_DEG = 13

/** The visitor has been quiet: Üki tilts his head to one side and blinks, curious. */
export function wonder(a: Animator): void {
  a.wonderT = WONDER_S
  // A blink right away (the blinker runs it as usual from here).
  if (a.blinker.t < 0) a.blinker.wait = Math.min(a.blinker.wait, 0.25)
}

/** 0..1 how much the head is tilted, `left` seconds before the tilt ends: eases in over 0.4 s, out over 0.6 s. */
export function wonderAmount(left: number): number {
  if (!(left > 0)) return 0
  const e = (x: number) => {
    const t = clamp(x, 0, 1)
    return t * t * (3 - 2 * t)
  }
  return Math.min(e((WONDER_S - left) / 0.4), e(left / 0.6))
}

/** How long the happy ^ ^ eyes last. */
export const SMILE_S = 0.6
const SMILE_IN_S = 0.1
const SMILE_OUT_S = 0.12

/** Happy eyes for 0.6 s (a click, an animal waking up). */
export function smile(a: Animator): void {
  a.smileT = SMILE_S
}

/** 0..1 how much the eyes are ^ ^, `left` seconds before the happy moment ends. Quick in, quick out. */
export function smileAmount(left: number): number {
  if (!(left > 0)) return 0
  const e = (x: number) => clamp(x, 0, 1) * clamp(x, 0, 1) * (3 - 2 * clamp(x, 0, 1))
  return Math.min(e((SMILE_S - left) / SMILE_IN_S), e(left / SMILE_OUT_S))
}

export function isSettled(a: Animator): boolean {
  return a.target !== null && a.settledKey === a.target.key
}

const smooth = (x: number) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}

export function stepAnimator(a: Animator, rawDt: number, input: Input): Pose {
  const dt = clamp(rawDt, 0.0005, 0.05)
  const { reduced, unit } = input
  a.time += dt
  const t = a.time

  // ---- Where: along the flight path, or fading between places (reduced motion) ----
  let mode: FlapMode = 'hover'
  let flightP = 0
  const f = a.flight
  if (f) {
    f.t += dt
    flightP = clamp(f.t / f.duration, 0, 1)
    const p = cubicPoint(f.curve, easeFlight(flightP))
    a.x = p.x
    a.y = p.y
    const e = easeFlight(flightP)
    a.k = f.fromK + (f.toK - f.fromK) * e
    // Fade in early when appearing, fade out late when slipping through the doorway.
    a.alpha =
      f.toAlpha >= f.fromAlpha
        ? f.fromAlpha + (f.toAlpha - f.fromAlpha) * smooth(flightP / 0.4)
        : f.fromAlpha + (f.toAlpha - f.fromAlpha) * smooth((flightP - 0.55) / 0.45)
    mode = flightMode(flightP)
    if (flightP >= 1) {
      a.flight = null
      a.alpha = f.toAlpha
      a.alphaGoal = f.toAlpha
      a.settledKey = a.target?.key ?? null
    }
  } else if (a.fading) {
    a.alpha = damp(a.alpha, 0, 4, dt)
    if (a.alpha < 0.03) {
      const target = a.fading
      a.x = target.x
      a.y = target.y
      a.k = target.k
      a.fading = null
      a.alphaGoal = target.alpha
      a.settledKey = target.key
    }
  } else {
    a.alpha = damp(a.alpha, a.alphaGoal, 3, dt)
  }

  if (a.happy > 0) {
    a.happy = Math.max(0, a.happy - dt)
    if (!f && !reduced) mode = 'happy'
  }
  if (a.smileT > 0) a.smileT = Math.max(0, a.smileT - dt)
  if (a.wonderT > 0) a.wonderT = Math.max(0, a.wonderT - dt)
  const hop = !reduced && a.happy > 0 ? Math.sin(Math.PI * (1 - a.happy / 1.4)) : 0

  // ---- Idle drift, so he never hangs perfectly still in the air ----
  const drift = reduced ? 0.25 : 1
  const hovering = !f
  const driftX = hovering ? 7 * drift * Math.sin(t * 0.7) : 0
  const driftY = hovering ? 5 * drift * Math.sin(t * 0.95 + 1) : 0
  const scale = unit * a.k
  const drawnX = a.x + driftX
  const drawnY = a.y + driftY - hop * 26 * scale
  const vxRaw = (drawnX - a.drawnX) / dt
  const vyRaw = (drawnY - a.drawnY) / dt
  a.drawnX = drawnX
  a.drawnY = drawnY
  const vxNew = damp(a.vx, vxRaw, 14, dt)
  a.ax = damp(a.ax, (vxNew - a.vx) / dt, 14, dt)
  a.vx = vxNew
  a.vy = damp(a.vy, vyRaw, 14, dt)

  // ---- Wings: pose follows the mode, flap phase keeps running ----
  const goal = wingPose(mode, reduced)
  const w = a.wing
  w.hz = damp(w.hz, goal.hz, 7, dt)
  w.amp = damp(w.amp, goal.amp, 9, dt)
  w.mid = damp(w.mid, goal.mid, 6, dt)
  w.outerAmp = damp(w.outerAmp, goal.outerAmp, 9, dt)
  w.spread = damp(w.spread, goal.spread, 5, dt)
  a.phase = (a.phase + w.hz * dt) % 1
  const angles = flapAngles(a.phase, w)
  const wave = flapWave(a.phase)

  // Body bobs opposite to the wings: wings up -> body dips.
  const bob = 0.3 * w.amp * wave + (reduced ? 1.5 : 3) * Math.sin(t * 1.2)
  const bobVel = (bob - a.lastFloat) / dt
  a.lastFloat = bob
  a.bobVel = damp(a.bobVel, bobVel, 14, dt)

  // ---- Bank into turns ----
  const bankGoal = reduced ? 0 : bankAngle(a.vx, a.ax) + 1.2 * Math.sin(t * 0.9)
  springStep(a.bank, bankGoal, 32, 8, dt)

  // ---- Gaze and head ----
  let gx = 0
  let gy = 0
  if (input.look) {
    gx = clamp((input.look.x - drawnX) / (OWL_W * scale * 0.9), -1, 1)
    gy = clamp((input.look.y - drawnY) / (OWL_W * scale * 0.7), -1, 1)
  }
  gx = clamp(gx + 0.12 * Math.sin(t * 0.43), -1, 1)
  gy = clamp(gy + 0.08 * Math.sin(t * 0.37 + 2), -1, 1)
  const att = input.attention
  const nod = input.speaking && !reduced ? 1.4 * Math.sin(t * 7.3) : 0
  const tilt =
    2.2 * Math.sin(t * 0.55) + (a.happy > 0 && !reduced ? 7 * Math.sin(a.happy * 14) : 0) + WONDER_TILT_DEG * wonderAmount(a.wonderT)
  springStep(a.headRot, gx * 7 + att * 8 + tilt + nod, 60, 11, dt)
  springStep(a.headX, gx * 5 + att * 6, 60, 11, dt)
  const gazeX = clamp(gx + att * 0.9, -1, 1)
  springStep(a.pupilX, gazeX * 11, 240, 24, dt)
  springStep(a.pupilY, gy * 8 + (att !== 0 ? 1 : 0), 240, 24, dt)

  // ---- Secondary motion: ears and tail feathers trail behind, then settle ----
  const vxu = a.vx / Math.max(scale, 0.05) // drawing units / s
  const drive = clamp(-vxu * 0.012 - a.headRot.v * 0.22 + a.bobVel * 0.04, -26, 26)
  springStep(a.earL, -3 + drive + 2 * Math.sin(t * 1.3), 70, 4.5, dt)
  springStep(a.earR, 3 + drive + 2 * Math.sin(t * 1.1 + 1), 64, 4.2, dt)
  const tailDrive = clamp(vxu * 0.016 + a.bobVel * 0.05, -22, 22)
  const tail = a.tail.map((s, i) => {
    springStep(s, tailDrive + 3 * Math.sin(t * 1.1 + i * 0.6), 36 + i * 4, 3.6 + i * 0.2, dt)
    return TAIL_FEATHERS[i].angle + s.x
  })

  // ---- Lantern: a pendulum hanging from the talons ----
  const axu = clamp(a.ax / Math.max(scale, 0.05), -4000, 4000)
  const sway = reduced ? 25 : 90
  pendulumStep(a.lantern, axu + sway * Math.sin(t * 1.1), { omega: 3.6, zeta: 0.09, length: 70 }, dt)
  a.lantern.a = clamp(a.lantern.a, -0.7, 0.7)

  const feathers: number[] = []
  for (let i = 0; i < PRIMARY_COUNT; i++) feathers.push(featherAngle(i, PRIMARY_COUNT, a.phase, w))

  const blink = stepBlinker(a.blinker, dt)

  return {
    x: drawnX,
    y: drawnY,
    k: a.k * (1 + 0.05 * hop),
    rot: a.bank.x,
    alpha: clamp(a.alpha, 0, 1),
    float: bob,
    bodyScale: 1 + 0.012 * Math.sin(t * 1.8),
    headRot: a.headRot.x,
    headX: a.headX.x,
    headY: gy * 3,
    earL: a.earL.x,
    earR: a.earR.x,
    wingInner: angles.inner,
    wingOuter: angles.outer,
    feathers,
    tail,
    pupilX: a.pupilX.x,
    pupilY: a.pupilY.x,
    lid: blink,
    smile: smileAmount(a.smileT),
    // A truly hanging lantern stays plumb a little against the owl's own roll.
    lantern: a.lantern.a * DEG - a.bank.x * 0.6,
    flame: 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 14.3),
    chestGlow: 0.5 + 0.1 * Math.sin(t * 2.1) + 0.05 * Math.sin(t * 3.7 + 1),
  }
}
