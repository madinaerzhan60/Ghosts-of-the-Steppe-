// Writes a Pose onto Üki's SVG groups. Only transform / opacity attributes change: no layout.

import { PRIMARY_COUNT, type Pose } from './ukiAnimator.ts'
import { VIEW_H, VIEW_W } from './ukiLayout.ts'
import { BODY_CENTER, EAR_L_PIVOT, EAR_R_PIVOT, EYE, LANTERN_PIVOT, NECK, TAIL_FEATHERS, TAIL_PIVOT, WRIST } from './ukiShapes.ts'

type Side = 'left' | 'right'

export type Rig = {
  svg: SVGSVGElement
  /** Drawing size in CSS px (set by sizeRig; changes only when the window is resized). */
  w: number
  h: number
  float: SVGGElement
  body: SVGGElement
  head: SVGGElement
  leftEar: SVGGElement
  rightEar: SVGGElement
  wing: Record<Side, SVGGElement>
  outer: Record<Side, SVGGElement>
  feathers: Record<Side, SVGGElement[]>
  tail: SVGGElement[]
  pupilL: SVGGElement
  pupilR: SVGGElement
  lidL: SVGGElement
  lidR: SVGGElement
  /** The open eye (disc, pupil, lid) and the happy ^ curve of each side. */
  openL: SVGGElement
  openR: SVGGElement
  smileL: SVGElement
  smileR: SVGElement
  lantern: SVGGElement
  glow: SVGGElement
  flame: SVGElement
  chestGlow: SVGElement
}

/** Pivot points (drawing units) live with the shapes, in ukiShapes. */
const EAR_L = EAR_L_PIVOT
const EAR_R = EAR_R_PIVOT

function get<T extends Element>(svg: SVGSVGElement, name: string): T {
  const el = svg.querySelector(`[data-rig="${name}"]`)
  if (!el) throw new Error(`Üki rig part missing: ${name}`)
  return el as unknown as T
}

export function collectRig(svg: SVGSVGElement): Rig {
  const feathers = (side: Side) => Array.from({ length: PRIMARY_COUNT }, (_, i) => get<SVGGElement>(svg, `${side}Feather${i}`))
  return {
    svg,
    w: VIEW_W,
    h: VIEW_H,
    float: get(svg, 'float'),
    body: get(svg, 'body'),
    head: get(svg, 'head'),
    leftEar: get(svg, 'leftEar'),
    rightEar: get(svg, 'rightEar'),
    wing: { left: get(svg, 'leftWing'), right: get(svg, 'rightWing') },
    outer: { left: get(svg, 'leftOuter'), right: get(svg, 'rightOuter') },
    feathers: { left: feathers('left'), right: feathers('right') },
    tail: TAIL_FEATHERS.map((_, i) => get<SVGGElement>(svg, `tail${i}`)),
    pupilL: get(svg, 'pupilL'),
    pupilR: get(svg, 'pupilR'),
    lidL: get(svg, 'lidL'),
    lidR: get(svg, 'lidR'),
    openL: get(svg, 'openL'),
    openR: get(svg, 'openR'),
    smileL: get(svg, 'smileL'),
    smileR: get(svg, 'smileR'),
    lantern: get(svg, 'lantern'),
    glow: get(svg, 'glow'),
    flame: get(svg, 'flame'),
    chestGlow: get(svg, 'chestGlow'),
  }
}

const n = (v: number) => v.toFixed(2)
const rot = (deg: number, x: number, y: number) => `rotate(${n(deg)} ${x} ${y})`

/** Size the drawing for `unit` px per drawing unit. Layout work: call on resize only, never per frame. */
export function sizeRig(rig: Rig, unit: number): void {
  rig.w = VIEW_W * unit
  rig.h = VIEW_H * unit
  rig.svg.style.width = `${rig.w.toFixed(1)}px`
  rig.svg.style.height = `${rig.h.toFixed(1)}px`
}

export function applyPose(rig: Rig, pose: Pose): void {
  const { w, h } = rig
  const style = rig.svg.style
  style.opacity = pose.alpha.toFixed(3)
  style.visibility = pose.alpha < 0.01 ? 'hidden' : 'visible'
  // Position the drawing's centre at (x, y); size and roll turn around that centre.
  style.transform = `translate3d(${(pose.x - w / 2).toFixed(1)}px, ${(pose.y - h / 2).toFixed(1)}px, 0) rotate(${n(pose.rot)}deg) scale(${pose.k.toFixed(4)})`

  rig.float.setAttribute('transform', `translate(0 ${n(pose.float)})`)
  rig.body.setAttribute(
    'transform',
    `translate(${BODY_CENTER.x} ${BODY_CENTER.y}) scale(${pose.bodyScale.toFixed(4)}) translate(${-BODY_CENTER.x} ${-BODY_CENTER.y})`,
  )
  rig.head.setAttribute('transform', `translate(${n(pose.headX)} ${n(pose.headY)}) ${rot(pose.headRot, NECK.x, NECK.y)}`)
  rig.leftEar.setAttribute('transform', rot(pose.earL, EAR_L.x, EAR_L.y))
  rig.rightEar.setAttribute('transform', rot(pose.earR, EAR_R.x, EAR_R.y))

  for (const side of ['left', 'right'] as const) {
    rig.wing[side].setAttribute('transform', `rotate(${n(pose.wingInner)})`)
    rig.outer[side].setAttribute('transform', rot(pose.wingOuter, WRIST.x, WRIST.y))
    rig.feathers[side].forEach((g, i) => g.setAttribute('transform', rot(pose.feathers[i], WRIST.x, WRIST.y)))
  }

  rig.tail.forEach((g, i) => g.setAttribute('transform', rot(pose.tail[i], TAIL_PIVOT.x, TAIL_PIVOT.y)))

  const pupil = `translate(${n(pose.pupilX)} ${n(pose.pupilY)})`
  rig.pupilL.setAttribute('transform', pupil)
  rig.pupilR.setAttribute('transform', pupil)
  const lidY = -(2 * EYE.r + 6) * (1 - pose.lid)
  const lid = `translate(0 ${n(lidY)})`
  rig.lidL.setAttribute('transform', lid)
  rig.lidR.setAttribute('transform', lid)
  // Happy moments: the open eyes give way to ^ ^.
  rig.openL.setAttribute('opacity', n(1 - pose.smile))
  rig.openR.setAttribute('opacity', n(1 - pose.smile))
  rig.smileL.setAttribute('opacity', n(pose.smile))
  rig.smileR.setAttribute('opacity', n(pose.smile))

  const swing = rot(pose.lantern, LANTERN_PIVOT.x, LANTERN_PIVOT.y)
  rig.lantern.setAttribute('transform', swing)
  rig.glow.setAttribute('transform', swing)
  rig.flame.setAttribute('ry', n(11 * pose.flame))
  rig.chestGlow.setAttribute('opacity', n(pose.chestGlow))
}
