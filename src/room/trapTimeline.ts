import type { Choice } from './decisions.ts' // with extension: the tests run it in Node
import type { Phase } from './roomFlow.ts'

/**
 * The camera trap in the snow leopard's autumn: when the visitor sends rangers and camera traps (B),
 * they set the trap themselves before the reaction. A day-to-night tint passes over the slope in
 * 3 s, the camera flashes softly, and the photo drops onto the scene like a print. Pure timing rules.
 */

/** The autumn decision (0 = spring). */
export const TRAP_DECISION = 2

/** The trap is offered only in the reaction to the autumn decision, when the visitor chose B. */
export function trapOffered(phase: Phase, choices: readonly Choice[]): boolean {
  return phase === 'reacting' && choices.length === TRAP_DECISION + 1 && choices[TRAP_DECISION] === 'B'
}

/** Seconds: the day -> night tint, the soft flash, the photo dropping onto the scene. */
export const TRAP_TIMES = { cycle: 3, flash: 0.8, drop: 1.1 } as const
export const TRAP_TOTAL = TRAP_TIMES.cycle + TRAP_TIMES.flash + TRAP_TIMES.drop

export type TrapStep = 'cycle' | 'flash' | 'drop' | 'done'

/** Which step the trap is in, `t` seconds after "Set the camera trap". Reduced motion: done at once (the photo just appears). */
export function trapStep(t: number, reduced = false): TrapStep {
  if (reduced) return 'done'
  if (!Number.isFinite(t) || t < TRAP_TIMES.cycle) return 'cycle'
  if (t < TRAP_TIMES.cycle + TRAP_TIMES.flash) return 'flash'
  if (t < TRAP_TOTAL) return 'drop'
  return 'done'
}

const clamp01 = (x: number) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0)
const smooth = (x: number) => {
  const k = clamp01(x)
  return k * k * (3 - 2 * k)
}

/** 0 = day .. 1 = night: the tint over the slope while the trap waits (it stays night afterwards). */
export const trapNight = (t: number): number => smooth(t / TRAP_TIMES.cycle)

/** The flash: never above 0.55, it rises in 0.15 s and fades out slowly. A soft glow, not a strobe. */
export function trapFlash(t: number): number {
  const s = t - TRAP_TIMES.cycle
  if (!Number.isFinite(s) || s <= 0 || s >= TRAP_TIMES.flash) return 0
  const up = 0.15
  return 0.55 * (s < up ? smooth(s / up) : 1 - smooth((s - up) / (TRAP_TIMES.flash - up)))
}
