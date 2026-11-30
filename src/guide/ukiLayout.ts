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
/** Üki's height in the hall: 22% of the screen height, but at least 160 px. */
export const HALL_HEIGHT = 0.22
export const HALL_MIN_PX = 160
/** On phones (narrow screens) he is a little smaller and stays above the subtitles. */
export const PHONE_MAX_WIDTH = 640
export const PHONE_HEIGHT = 0.18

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

export const isPhone = (vp: Viewport) => vp.w <= PHONE_MAX_WIDTH

/** Üki's height in the hall, px: 22% of the screen (at least 160 px), 18% on phones. */
export function hallHeightPx(vp: Viewport): number {
  return isPhone(vp) ? vp.h * PHONE_HEIGHT : Math.max(HALL_MIN_PX, vp.h * HALL_HEIGHT)
}

/** Size relative to the welcome size. */
function hallK(vp: Viewport): number {
  return hallHeightPx(vp) / (OWL_H * baseScale(vp))
}

/** The middle of the drawn content (ears to lantern) is a little below the middle of the drawing. */
const CONTENT_MID = (DRAW_TOP + DRAW_BOTTOM) / 2

/** A case on the screen, in CSS px: its centre, half its size, and where its floor is. */
export type CaseRect = { x: number; y: number; halfW: number; halfH: number; floorY: number }

/** Share of the screen height kept clear at the top (counter, sound) and, on desktop, at the bottom (buttons, subtitles). */
const BAND_TOP = 0.14
const BAND_BOTTOM = 0.72

type Box = { x: number; y: number; hw: number; hh: number }
const overlaps = (a: Box, b: Box, gap = 0) => Math.abs(a.x - b.x) < a.hw + b.hw + gap && Math.abs(a.y - b.y) < a.hh + b.hh + gap

/**
 * Where Üki hovers in the hall: BESIDE the case in front of the visitor, at about mid height, on the
 * side with more room, never over the case or the buttons (the top and bottom bands stay clear; on a
 * phone he stays above the subtitles). Returns the centre of the drawing and the size.
 */
export function besideCase(vp: Viewport, rect: CaseRect | null, subtitleTop: number): { x: number; y: number; k: number } {
  const k = hallK(vp)
  const s = baseScale(vp) * k
  const ow = OWL_W * s
  const oh = OWL_H * s
  const margin = 12
  const gap = ow * 0.12 + 14
  const top = vp.h * BAND_TOP + oh / 2
  const bottomEdge = isPhone(vp) ? subtitleTop * vp.h - 10 : vp.h * BAND_BOTTOM
  const bottom = Math.max(top, bottomEdge - oh / 2)
  const clampY = (y: number) => Math.min(bottom, Math.max(top, y))
  const clampX = (x: number) => Math.min(vp.w - margin - ow / 2, Math.max(margin + ow / 2, x))
  const fitsX = (x: number) => x - ow / 2 >= margin && x + ow / 2 <= vp.w - margin
  const midY = clampY(vp.h * 0.46)
  const out = (x: number, y: number) => ({ x, y: y - (CONTENT_MID - VIEW_H / 2) * s, k })

  if (!rect) return out(clampX(vp.w * 0.16), midY) // no case in front (the far end): hover at the left
  const box: Box = { x: rect.x, y: rect.y, hw: rect.halfW, hh: rect.halfH }
  const owl = (x: number, y: number): Box => ({ x, y, hw: ow / 2, hh: oh / 2 })
  const right = rect.x + rect.halfW + gap + ow / 2
  const left = rect.x - rect.halfW - gap - ow / 2
  const sides = rect.x < vp.w / 2 ? [right, left] : [left, right]
  for (const x of sides) if (fitsX(x) && !overlaps(owl(x, midY), box)) return out(x, midY)
  // No room at either side: above the case, then below it.
  const above = clampY(rect.y - rect.halfH - gap - oh / 2)
  const below = clampY(rect.floorY + gap + oh / 2)
  for (const y of [above, below]) {
    const x = clampX(rect.x)
    if (!overlaps(owl(x, y), box)) return out(x, y)
  }
  return out(clampX(sides[0]!), midY)
}

/** Case the visitor looks at: -1 left wall, 1 right wall, 0 none. */
export type Side = -1 | 0 | 1

/** The hall target: beside the case in front (one key per case, so he flies over when the case changes). */
export function hallTarget(vp: Viewport, caseId: string | null, rect: CaseRect | null, subtitleTop = 0.82): Target {
  const p = besideCase(vp, rect, subtitleTop)
  return { key: caseId && rect ? `hall:${caseId}` : 'hall', x: p.x, y: p.y, k: p.k, alpha: 1 }
}

/**
 * The soft round shadow / glow on the floor under Üki in the hall: centred under him, on the floor line
 * of the case he hovers beside (never above his lantern), fading with him. Sizes in CSS px.
 */
export function floorShadow(
  vp: Viewport,
  pose: { x: number; y: number; k: number; alpha: number },
  unit: number,
  rect: CaseRect | null,
): { x: number; y: number; w: number; h: number; opacity: number } {
  const s = unit * pose.k
  const w = OWL_W * s * 0.8
  const h = w * 0.22
  const lanternBottom = pose.y + (DRAW_BOTTOM - VIEW_H / 2) * s
  const floor = rect && Number.isFinite(rect.floorY) ? rect.floorY : lanternBottom + OWL_H * s * 0.25
  const y = Math.min(vp.h - h / 2, Math.max(floor, lanternBottom + h / 2 + 6))
  return { x: pose.x, y, w, h, opacity: Math.min(1, Math.max(0, pose.alpha)) * 0.9 }
}
/** Screen point where the museum doors are (centre of the doorway). */
export const DOOR_SCREEN = { x: 0.5, y: 0.6 } as const

type PlanInput = {
  stage: Stage
  doorOpen: number
  vp: Viewport
  /** Top of the subtitle block, share of the viewport height. */
  subtitleTop: number
  /** The case in front of the visitor and where it is on the screen (null = none). */
  hall: { caseId: string; rect: CaseRect } | null
}

/** Where Üki should be now, or null before it has appeared. */
export function planTarget({ stage, doorOpen, vp, subtitleTop, hall }: PlanInput): Target | null {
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
      return hallTarget(vp, hall?.caseId ?? null, hall?.rect ?? null, subtitleTop)
  }
}
