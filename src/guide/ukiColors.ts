// Üki's feather and lantern colors, defined once (the amber eyes, warm white and dark indigo come
// from the shared palette). Shading is done with gradients and opacity of these, not new hues.
import { palette } from '../theme/palette'

export const uki = {
  /** Soft grey-brown: edges, shadows, feather bars. */
  feather: '#8a7a6a',
  /** Mid cream-grey. */
  featherMid: '#c9b9a3',
  /** Light cream: chest, face disc, highlights. */
  cream: '#efe3cf',
  /** Lantern glow. */
  lantern: '#ffcf86',
  /** Huge warm amber eyes. */
  eye: palette.ghost,
  /** Warm white: lantern flame, eye centre. */
  warm: palette.lamp,
  /** Pupils: deep indigo, never pure black. */
  pupil: palette.background,
} as const
