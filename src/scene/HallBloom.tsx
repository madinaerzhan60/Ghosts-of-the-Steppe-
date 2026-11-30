import { useMemo } from 'react'
import { animalColor } from '../content/animalColor'
import { LIGHT_MODE } from '../config/quality'
import { useFinaleUnlocked } from '../lantern/useLantern'
import { palette } from '../theme/palette'
import { BloomField } from './BloomField'
import { HALL_SPROUTS, hallSprouts } from './bloomLayout'

const GRASS = [palette.grassTeal, palette.grassSage, palette.grassViolet] as const
/** The pedestal's half width (see DisplayCase): the glass is 0.84 m, the pedestal 8 cm wider each side. */
const PEDESTAL_HALF = 0.5

/** When all four cases are lit, the whole corridor floor comes into bloom, from the entrance to the window. */
export function HallBloom() {
  const unlocked = useFinaleUnlocked()
  const sprouts = useMemo(() => hallSprouts(PEDESTAL_HALF, LIGHT_MODE ? HALL_SPROUTS / 2 : HALL_SPROUTS), [])
  const flowers = useMemo(() => [animalColor('turan-tiger'), animalColor('saiga'), animalColor('snow-leopard'), animalColor('caspian-seal')], [])
  return <BloomField sprouts={sprouts} active={unlocked} grassColors={GRASS} flowerColors={flowers} />
}
