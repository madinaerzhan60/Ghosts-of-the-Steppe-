// Üki's colors, defined once (the amber eyes, warm white and dark indigo come from the shared
// palette). Shading is done with gradients and opacity of these, not with new hues.
import { palette } from '../theme/palette.ts'

export const uki = {
  /** Warm dark brown: soft outlines, shading, pupils' rim. */
  feather: '#6f5238',
  /** Body and head: warm brown. */
  body: '#9c7b5e',
  /** Lighter brown (highlights on the head and body). */
  bodyLight: '#b4936f',
  /** Wings: slightly darker than the body... */
  wing: '#85664c',
  /** Small covert feathers near the wing root: lighter. */
  wingEdge: '#b9997a',
  /** Tips of the wing's feathers: slightly darker. */
  wingTip: '#6b4f38',
  /** Ear tufts: darker tips. */
  tuftTip: '#5f4430',
  /** Belly: soft cream. */
  cream: '#efe3cf',
  /** Facial disc (heart-shaped, around the eyes): a little lighter and warmer than the belly. */
  face: '#f7ecd9',
  /** Small soft beak and the toes: warm orange. */
  beak: '#e9a15a',
  /** Cheek blush (drawn at 40% opacity). */
  blush: '#f3a6a0',
  /** Eye highlights. */
  white: '#ffffff',
  /** Lantern glow. */
  lantern: '#ffcf86',
  /** Huge warm amber eyes (#f0b968). */
  eye: palette.ghost,
  /** Warm white: lantern flame. */
  warm: palette.lamp,
  /** Pupils: deep indigo, never pure black. */
  pupil: palette.background,
} as const
