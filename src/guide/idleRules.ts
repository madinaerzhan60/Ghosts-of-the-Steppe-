/**
 * When the visitor does nothing for a while, Üki wonders aloud: he tilts his head, blinks and asks
 * "Can you hear the steppe?". Once per stop. Pure rules plus a tiny cue for the drawing, no DOM.
 */

/** Seconds without any input before Üki speaks up. */
export const IDLE_SECONDS = 20

export type IdleState = {
  /** Seconds since the last input (only counted while Üki may speak). */
  quiet: number
  /** The stops where he has already asked. */
  asked: ReadonlySet<string>
}

export const IDLE_START: IdleState = { quiet: 0, asked: new Set() }

/** Any input (pointer, wheel, key, touch): the quiet starts again from zero. */
export const idleInput = (s: IdleState): IdleState => (s.quiet === 0 ? s : { ...s, quiet: 0 })

/**
 * One step of `dt` seconds at stop `stop`. While Üki may not speak (a story is open, he is talking,
 * the visitor is not in the hall) the quiet does not count up. `fire` is true exactly once per stop,
 * after IDLE_SECONDS of quiet there.
 */
export function idleStep(s: IdleState, dt: number, stop: string | null, maySpeak: boolean): { state: IdleState; fire: boolean } {
  if (!maySpeak || stop === null || !Number.isFinite(dt) || dt <= 0) return { state: s, fire: false }
  if (s.asked.has(stop)) return { state: s, fire: false }
  const quiet = s.quiet + Math.min(dt, 1) // a long pause of the tab is not "doing nothing"
  if (quiet < IDLE_SECONDS) return { state: { ...s, quiet }, fire: false }
  const asked = new Set(s.asked)
  asked.add(stop)
  return { state: { quiet: 0, asked }, fire: true }
}

// ---- The cue for the drawing: the idle check raises it, Üki's frame loop plays it ----

let wonderCue = 0

/** Ask Üki's drawing to tilt his head and blink (see UkiGuide). */
export function cueWonder(): void {
  wonderCue++
}

/** A number that grows each time a wonder was cued. */
export const wonderCount = (): number => wonderCue
