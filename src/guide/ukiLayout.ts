// Where Üki is on the screen, in each part of the visit. Pure functions of the viewport.
// Positions are the centre of Üki's drawing in CSS pixels; `k` is its size relative to the welcome size.

import type { Stage } from '../opening/openingStore.ts'
import type { Vec } from './motion/flight.ts'
import { DRAW_BOTTOM, DRAW_TOP } from './ukiShapes.ts'

/** Size of the drawing's coordinate system (see UkiArt). */
export const VIEW_W = 600
export const VIEW_H = 560
/** Ear tips to the bottom of the lantern. */
export const OWL_H = DRAW_BOTTOM - DRAW_TOP
/** Wing tip to wing tip when fully spread. */
export const OWL_W = 400
/** Üki's height at the welcome in front of the doors, share of the screen height (at most). */
export const WELCOME_HEIGHT = 0.22
/** Üki's height in the hall, px. */
export const HALL_HEIGHT_PX = 120

export type Viewport = { w: number; h: number }

export type Target = {
  /** Same key = same place: a new key starts a new flight. */
  key: string
  x: number
  y: number
  /** Size relative to the welcome size. */
  k: number
  /** 0 = gone through the doorway, 1 = visible. */
  alpha: number
}

/** Pixels per drawing unit at welcome size: Üki fills at most 22% of the height, never wider than the screen. */
export function baseScale(vp: Viewport): number {
  return Math.min((vp.h * WELCOME_HEIGHT) / OWL_H, (vp.w * 0.92) / OWL_W)
}

/** Where Üki enters from at the start: just off the right edge, a little above the middle. */
export function enterFrom(vp: Viewport): Vec {
  return { x: vp.w + OWL_W * baseScale(vp) * 0.6, y: vp.h * 0.3 }
}

/** The subtitle column is 44rem (704 px at 16 px/rem) wide, centred, plus its padding. */
const SUBTITLE_HALF = 352 + 24

function hallK(vp: Viewport): number {
  return HALL_HEIGHT_PX / (OWL_H * baseScale(vp))
}

/** Home in the hall: bottom-left, beside the subtitle line (above it on narrow screens). */
export function hallHome(vp: Viewport): Vec {
  const k = hallK(vp)
  const s = baseScale(vp) * k
  const halfW = (OWL_W * s) / 2
  const gap = vp.w / 2 - SUBTITLE_HALF
  const bottom = vp.h - Math.max(vp.h * 0.05, 24)
  // The lantern hangs below the drawing's centre, so lift the centre to keep it on screen.
  if (gap > halfW * 2 + 24) return { x: gap / 2, y: bottom - (DRAW_BOTTOM - VIEW_H / 2) * s }
  return { x: Math.max(halfW + 12, vp.w * 0.16), y: vp.h * 0.7 }
}

/** Case the visitor looks at: -1 left wall, 1 right wall, 0 none. */
export type Side = -1 | 0 | 1

export function hallTarget(vp: Viewport, side: Side): Target {
  const home = hallHome(vp)
  const k = hallK(vp)
  if (side === 0) return { key: 'hall', x: home.x, y: home.y, k, alpha: 1 }
  // A little toward the case, not all the way.
  const caseX = side < 0 ? vp.w * 0.22 : vp.w * 0.78
  return {
    key: `hall:${side}`,
    x: home.x + (caseX - home.x) * 0.4,
    y: home.y + (vp.h * 0.6 - home.y) * 0.35,
    k,
    alpha: 1,
  }
}

/** Screen point where the museum doors are (centre of the doorway). */
export const DOOR_SCREEN = { x: 0.5, y: 0.6 } as const

type PlanInput = {
  stage: Stage
  doorOpen: number
  vp: Viewport
  /** Top of the subtitle block, share of the viewport height. */
  subtitleTop: number
  side: Side
}

/** Where Üki should be now, or null before it has appeared. */
export function planTarget({ stage, doorOpen, vp, subtitleTop, side }: PlanInput): Target | null {
  const door = { x: vp.w * DOOR_SCREEN.x, y: vp.h * DOOR_SCREEN.y }
  switch (stage) {
    case 'title':
    case 'name': // Üki asks the name himself, with the small Üki of the question panel
    case 'walk':
      return null
    case 'arrive':
    case 'speak': {
      const owlH = OWL_H * baseScale(vp)
      // Slightly above the middle, and never under the subtitles.
      const y = Math.min(vp.h * 0.44, (subtitleTop - 0.05) * vp.h - owlH / 2)
      return { key: 'welcome', x: vp.w / 2, y, k: 1, alpha: 1 }
    }
    case 'fly':
      return { key: 'door', x: door.x, y: door.y, k: 0.42, alpha: 1 }
    case 'open':
      // Waits at the doors, then slips through them as soon as they are ajar.
      if (doorOpen < 0.3) return { key: 'door', x: door.x, y: door.y, k: 0.42, alpha: 1 }
      return { key: 'doorway', x: door.x, y: door.y + vp.h * 0.03, k: 0.1, alpha: 0 }
    case 'enter':
      return { key: 'doorway', x: door.x, y: door.y + vp.h * 0.03, k: 0.1, alpha: 0 }
    case 'hall':
      return hallTarget(vp, side)
  }
}
