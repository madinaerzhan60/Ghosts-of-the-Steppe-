import { useMemo } from 'react'
import { animalColor } from '../content/animalColor'
import { LIGHT_MODE } from '../config/quality'
import { useIsLit } from '../lantern/useLantern'
import { palette } from '../theme/palette'
import { BloomField } from './BloomField'
import { CASE_SPROUTS, caseSprouts } from './bloomLayout'
import type { CaseDef } from './layout'

const GRASS = [palette.grassTeal, palette.grassSage, palette.grassViolet] as const

/** Grass and small wildflowers in the animal's own colour grow around the pedestal once its case is lit. */
export function CaseBloom({ def, pedestalHalf }: { def: CaseDef; pedestalHalf: number }) {
  const lit = useIsLit(def.id)
  const sprouts = useMemo(() => caseSprouts(def, pedestalHalf, LIGHT_MODE ? CASE_SPROUTS / 2 : CASE_SPROUTS), [def, pedestalHalf])
  const flowers = useMemo(() => [animalColor(def.animal), palette.lamp, animalColor(def.animal)], [def.animal])
  return <BloomField sprouts={sprouts} active={lit} grassColors={GRASS} flowerColors={flowers} />
}
