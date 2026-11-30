import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { getEntered, getStage, openingLive, stageAtLeast } from '../opening/openingStore'
import { getWalkTarget, setWalkLimits, walkTo } from '../walk/walkInput'
import { getCameraPose, OPENING, OPENING_PAGES, openingFraction, TOTAL_PAGES } from './cameraPath'
import { awake } from '../awaken/awakeStore'
import { getClosePose } from '../awaken/closePose'
import { CASES } from './layout'
import { facingCase } from './facingCase'
import { nearestCase } from './nearestCase'

const pos = new Vector3()
const target = new Vector3()
const caseClosePos = new Vector3()
const caseCloseTarget = new Vector3()

/** How quickly the camera catches up with the walk target (slow, dreamy, never abrupt). */
const FOLLOW = 2.2
/** How quickly the camera glides to a case being awakened, and back (about 1.5 s). */
const GLIDE = 2.2

export function CameraRig() {
  const rig = useRef({ pages: 0, awake: 0, entering: false })

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const stage = getStage()

    // The welcome gates the walk: it stops at the closed doors until they open,
    // and once inside the visitor can't walk back out.
    const doors = OPENING.doors * OPENING_PAGES
    // Once the doors are open the walk still waits at the threshold: only the Enter button
    // (or the open door) carries the visitor in. Scrolling, keys and clicks cannot.
    if (!stageAtLeast(stage, 'enter')) setWalkLimits(0, doors)
    else if (!stageAtLeast(stage, 'hall')) setWalkLimits(doors, getEntered() ? TOTAL_PAGES : doors)
    else setWalkLimits(OPENING_PAGES, TOTAL_PAGES)
    if (getEntered() && !rig.current.entering) {
      rig.current.entering = true
      walkTo(OPENING_PAGES) // into the hall, once
    }

    const r = rig.current
    r.pages = MathUtils.damp(r.pages, getWalkTarget(), FOLLOW, delta)
    openingLive.cameraPages = r.pages
    openingLive.opening = openingFraction(r.pages)

    getCameraPose(r.pages, pos, target)

    // Awakening a case: glide close to its glass (and back again when the visitor leaves).
    r.awake = MathUtils.damp(r.awake, awake.active ? 1 : 0, GLIDE, delta)
    if (r.awake > 1e-3) {
      const def = CASES.find((c) => c.id === awake.active) ?? CASES.find((c) => c.id === nearestCase.id)
      if (def) {
        getClosePose(def, caseClosePos, caseCloseTarget)
        const k = MathUtils.smootherstep(r.awake, 0, 1)
        pos.lerp(caseClosePos, k)
        target.lerp(caseCloseTarget, k)
      }
    }

    camera.position.copy(pos)
    openingLive.cameraZ = pos.z
    camera.lookAt(target)

    // The case in front of the camera (never the one just passed).
    const facing = facingCase(pos.x, pos.z, CASES)
    nearestCase.id = facing?.id ?? ''
    nearestCase.distance = facing?.distance ?? Infinity
  })

  return null
}
