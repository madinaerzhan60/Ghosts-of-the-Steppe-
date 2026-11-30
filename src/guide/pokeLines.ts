/** Picks a random line that differs from the one before (when there is more than one). */
export function pickLine<T>(lines: readonly T[], last: T | null, rand: () => number = Math.random): T {
  if (lines.length === 0) throw new Error('pickLine: no lines')
  const pool = lines.length > 1 ? lines.filter((l) => l !== last) : lines
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]
}
