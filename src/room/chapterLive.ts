/** The chapter title on screen, written by DecisionRoom and read by the title components. */
export const chapterLive = {
  /** Which season (0..3) is showing, or null. */
  season: null as number | null,
  /** performance.now() / 1000 when the title started. */
  startedAt: 0,
  /** Seconds after the start at which the visitor skipped it, or null. */
  skipAt: null as number | null,
}

/** Seconds since the title started. */
export const titleElapsed = (): number => performance.now() / 1000 - chapterLive.startedAt
