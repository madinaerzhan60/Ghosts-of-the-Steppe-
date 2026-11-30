import { Vector3, type PerspectiveCamera } from 'three'
import type { CaseDef } from './layout'

/** Where a case is on the screen, in CSS px. */
export type CaseScreen = {
  /** Centre of the statue. */
  x: number
  y: number
  /** Half its width and height on the screen. */
  halfW: number
  halfH: number
  /** The floor under it. */
  floorY: number
  /** True while it is in front of the camera. */
  ahead: boolean
}

/**
 * Mutable, non-reactive store: every case projected to the screen. Written every frame by CameraRig,
 * read every frame by Üki so he can hover beside the case in front of the visitor.
 */
export const caseScreen: Record<string, CaseScreen> = {}

/** The statue's centre and size in metres (a case is about 1.8 m wide and 2.2 m tall). */
const STATUE_Y = 1.3
const HALF_W = 0.9
const HALF_H = 1.1

const p = new Vector3()

function toScreen(v: Vector3, camera: PerspectiveCamera, w: number, h: number): { x: number; y: number; ahead: boolean } {
  const ahead = v.clone().applyMatrix4(camera.matrixWorldInverse).z < 0
  p.copy(v).project(camera)
  return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, ahead }
}

/** Projects every case with the camera as it is now. `w`, `h`: the viewport in CSS px. */
export function projectCases(camera: PerspectiveCamera, cases: readonly CaseDef[], w: number, h: number): void {
  camera.updateMatrixWorld()
  for (const c of cases) {
    const centre = toScreen(new Vector3(c.x, STATUE_Y, c.z), camera, w, h)
    const side = toScreen(new Vector3(c.x + HALF_W, STATUE_Y, c.z), camera, w, h)
    const top = toScreen(new Vector3(c.x, STATUE_Y + HALF_H, c.z), camera, w, h)
    const floor = toScreen(new Vector3(c.x, 0, c.z), camera, w, h)
    caseScreen[c.id] = {
      x: centre.x,
      y: centre.y,
      halfW: Math.abs(side.x - centre.x),
      halfH: Math.abs(centre.y - top.y),
      floorY: floor.y,
      ahead: centre.ahead && Number.isFinite(centre.x) && Number.isFinite(centre.y),
    }
  }
}
