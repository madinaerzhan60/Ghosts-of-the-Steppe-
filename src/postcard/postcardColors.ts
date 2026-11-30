// Colors that belong to the postcard only (everything else comes from the shared palette).
import { palette } from '../theme/palette.ts'

export const postcard = {
  /** Handwriting ink on the cream paper: deep blue, never black. */
  ink: palette.ridgeNear,
  /** The cream paper. */
  paper: palette.cream,
  /** Front text: warm white over the picture. */
  frontText: palette.lamp,
  /** Soft shadow behind the front text. */
  shadow: palette.background,
  /** Üki's wax seal: amber-red wax, light and dark sides, and the shadow under the seal. */
  waxLight: '#e8743f',
  wax: '#c4452f',
  waxDark: '#8f2f22',
} as const
