/**
 * Which ambient sound each story scene has. Pure data: the sound itself is made in ambientSound.ts.
 * Wind for the mountains and the steppe, soft water for the river and the sea, crackling snow in winter.
 */
export type Mix = { wind: number; water: number; snow: number }

export const SILENT: Mix = { wind: 0, water: 0, snow: 0 }

const WIND: Mix = { wind: 1, water: 0, snow: 0 }
const WATER: Mix = { wind: 0.15, water: 1, snow: 0 }
const SNOW: Mix = { wind: 0.35, water: 0, snow: 1 }

const BY_SCENE: Record<string, Mix> = {
  // The snow leopard: mountains near Almaty. Wind, and crackling snow in winter.
  '01-prologue': WIND,
  '02-spring': { wind: 0.7, water: 0.35, snow: 0 }, // thaw: a little running water
  '03-summer': WIND,
  '04-autumn': WIND,
  '05-winter': SNOW,
  '06-end-bright': WIND,
  '06-end-middle': WIND,
  '06-end-faded': WIND,
  // The Turan tiger: reeds along the Ili river, then silence, then the river again.
  '11-tiger-home': WATER,
  '12-tiger-gone': WIND,
  '13-tiger-return': WATER,
  // The saiga: the open steppe.
  '21-saiga-home': WIND,
  '22-saiga-almost-gone': WIND,
  '23-saiga-back': WIND,
  // The Caspian seal: the sea.
  '31-seal-home': WATER,
  '32-seal-danger': WATER,
  '33-seal-hope': WATER,
}

/** The mix for a scene id. The leopard's choice scenes (`03-summer-a`, `-b`) sound like their season. */
export function ambienceFor(sceneId: string): Mix {
  const exact = BY_SCENE[sceneId]
  if (exact) return exact
  const season = sceneId.replace(/-[ab]$/, '')
  return BY_SCENE[season] ?? SILENT
}
