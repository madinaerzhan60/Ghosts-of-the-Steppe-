import { ROOM_TEXT } from './roomText.ts'

/** The chapter title of a season: its name from room.en.json in capitals, or null if there is no such season. */
export function seasonTitle(index: number): string | null {
  const season = Number.isInteger(index) ? ROOM_TEXT.decisions[index]?.season : undefined
  return typeof season === 'string' && season.trim() !== '' ? season.trim().toLocaleUpperCase('en') : null
}
