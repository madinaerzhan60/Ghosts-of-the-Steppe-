/**
 * Timing of the story captions: the words of a line appear one after another, then the next
 * line starts after a short pause. Pure, so the components and the tests share one source.
 */

/** Seconds between two words of the same line. */
export const WORD_STEP_SECONDS = 0.2
/** Seconds each word takes to fade in. */
export const WORD_FADE_SECONDS = 0.7
/** Pause between the last word of a line and the first word of the next one. */
export const LINE_PAUSE_SECONDS = 1.1

export function wordsOf(line: string): string[] {
  return line.split(/\s+/).filter(Boolean)
}

/**
 * The words of a quoted line, with the quotation marks attached to the words themselves: the opening
 * quote to the first word, the closing quote to the last (both on a one-word line). They then fade in
 * with those words, instead of showing before the line starts.
 */
export function quotedWords(line: string): string[] {
  const words = wordsOf(line)
  if (words.length === 0) return []
  words[0] = `\u201c${words[0]}`
  words[words.length - 1] = `${words[words.length - 1]}\u201d`
  return words
}

/** Seconds after the beat starts when line `index` begins. */
export function lineStart(lines: readonly string[], index: number): number {
  let t = 0
  for (let i = 0; i < index && i < lines.length; i++) {
    t += wordsOf(lines[i]!).length * WORD_STEP_SECONDS + LINE_PAUSE_SECONDS
  }
  return t
}

/** Seconds after the beat starts when the last word has fully appeared. */
export function beatSeconds(lines: readonly string[]): number {
  if (lines.length === 0) return 0
  const last = lines.length - 1
  return lineStart(lines, last) + Math.max(0, wordsOf(lines[last]!).length - 1) * WORD_STEP_SECONDS + WORD_FADE_SECONDS
}

/** Seconds from the start of the beat to when the last line has started (the old "step" timing). */
export function lastLineStart(lines: readonly string[]): number {
  return lines.length === 0 ? 0 : lineStart(lines, lines.length - 1)
}
