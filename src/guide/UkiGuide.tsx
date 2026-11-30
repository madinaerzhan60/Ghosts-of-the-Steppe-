import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react'
import { awake } from '../awaken/awakeStore'
import { getStage, openingLive, stageAtLeast, useStage } from '../opening/openingStore'
import { CASES } from '../scene/layout'
import { caseHover } from '../scene/caseHover'
import { nearestCase } from '../scene/nearestCase'
import { screenLayout } from '../ui/screenLayout'
import type { Vec } from './motion/flight'
import { SPOT, spotForCamera, type GuideSpot } from './guideSpots'
import { createAnimator, goTo, isSettled, poke, smile, stepAnimator, type Animator } from './ukiAnimator'
import { UkiArt } from './UkiArt'
import { baseScale, enterFrom, planTarget, type Side } from './ukiLayout'
import { applyPose, collectRig, sizeRig, type Rig } from './ukiRig'
import './uki.css'

type Props = {
  /** Üki is speaking (a subtitle line is up): he nods a little. */
  speaking: boolean
  /** The overlay (decision room, story) covers the hall: stop animating. */
  paused: boolean
  /** Called when Üki has settled at a new spot. */
  onArrive: (spot: GuideSpot) => void
  /** The visitor clicked Üki (he does his happy flap by himself). */
  onPoke: () => void
}

/** A case closer than this (metres) counts as "the one the visitor looks at". */
const LOOK_RANGE = 4.5

/** Üki, the guide owl: a live, code-drawn 2D character on top of the 3D scene. */
export function UkiGuide(props: Props) {
  const stage = useStage()
  if (!stageAtLeast(stage, 'arrive')) return null
  return <UkiStage {...props} />
}

function caseSide(id: string | null): Side {
  const def = id ? CASES.find((c) => c.id === id) : undefined
  return def ? def.side : 0
}

function UkiStage(props: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const live = useRef(props)
  const anim = useRef<Animator | null>(null)
  const rigRef = useRef<Rig | null>(null)
  const pointer = useRef<{ x: number; y: number; touch: boolean } | null>(null)
  const reduced = useRef(false)

  useEffect(() => {
    live.current = props
  })

  // Build the rig once and follow the pointer / reduced-motion setting.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    rigRef.current = collectRig(svg)
    const vp = { w: window.innerWidth, h: window.innerHeight }
    const from = enterFrom(vp)
    anim.current = createAnimator({ x: from.x, y: from.y, k: 1, alpha: 1 })

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    reduced.current = mq?.matches ?? false
    const onMq = () => {
      reduced.current = mq?.matches ?? false
    }
    mq?.addEventListener('change', onMq)

    const onMove = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    return () => {
      mq?.removeEventListener('change', onMq)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      rigRef.current = null
      anim.current = null
    }
  }, [])

  // The frame loop. Stops while the tab is hidden or an overlay covers the hall.
  const { paused } = props
  useEffect(() => {
    if (paused) return
    let raf = 0
    let last = 0
    let size = { w: -1, h: -1 }
    let arrivedKey: string | null = null
    let arrivedSpot: GuideSpot | null = null
    /** How many animals are awake: when it grows, an animal has just woken and Üki is happy. */
    const awakeCount = () => Object.values(awake.phases).filter((p) => p === 'ghost').length
    let ghosts = awakeCount()

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const a = anim.current
      const rig = rigRef.current
      if (!a || !rig) return
      const dt = last ? (now - last) / 1000 : 1 / 60
      last = now

      const nowAwake = awakeCount()
      if (nowAwake > ghosts) smile(a)
      ghosts = nowAwake

      const vp = { w: window.innerWidth, h: window.innerHeight }
      const unit = baseScale(vp)
      if (vp.w !== size.w || vp.h !== size.h) {
        size = vp
        sizeRig(rig, unit)
      }

      // What the visitor looks at: the case under the pointer, the awake case, or the nearest one.
      const stage = getStage()
      const inHall = stage === 'hall'
      const wakeSide = caseSide(awake.active)
      const hoverSide = caseSide(caseHover.id)
      const nearSide = nearestCase.distance < LOOK_RANGE ? caseSide(nearestCase.id) : 0
      const side: Side = inHall ? (wakeSide || hoverSide || nearSide) : 0

      const target = planTarget({ stage, doorOpen: openingLive.doorOpen, vp, subtitleTop: screenLayout.subtitleTop, side })
      const isReduced = reduced.current
      if (target) goTo(a, target, isReduced)

      // Pupils follow the mouse; on touch (or when a case wakes) they follow the active case.
      const ptr = pointer.current
      let look: Vec | null = null
      if (side !== 0 && (wakeSide !== 0 || !ptr || ptr.touch)) look = { x: vp.w * (side < 0 ? 0.2 : 0.8), y: vp.h * 0.5 }
      else if (ptr) look = { x: ptr.x, y: ptr.y }

      const pose = stepAnimator(a, dt, {
        unit,
        look,
        attention: wakeSide !== 0 ? wakeSide : hoverSide !== 0 ? hoverSide : 0,
        speaking: live.current.speaking,
        reduced: isReduced,
      })
      applyPose(rig, pose)

      // Tell the story when he has settled somewhere.
      if (isSettled(a) && a.target) {
        const key = a.target.key
        if (key === 'welcome' || key === 'door') {
          if (arrivedKey !== key) {
            arrivedKey = key
            live.current.onArrive(key === 'welcome' ? SPOT.welcome : SPOT.door)
          }
        } else if (inHall) {
          const spot = spotForCamera(openingLive.cameraZ, CASES.map((c) => c.z))
          if (arrivedSpot !== spot) {
            arrivedSpot = spot
            live.current.onArrive(spot)
          }
        }
      }
    }

    const start = () => {
      cancelAnimationFrame(raf)
      last = 0
      raf = requestAnimationFrame(frame)
    }
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf)
      else start()
    }
    document.addEventListener('visibilitychange', onVisibility)
    if (!document.hidden) start()
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(raf)
    }
  }, [paused])

  const handlePoke = (e: MouseEvent | KeyboardEvent) => {
    e.stopPropagation()
    if (anim.current) poke(anim.current)
    live.current.onPoke()
  }

  return (
    <div className="uki-layer">
      <UkiArt svgRef={svgRef} onPoke={handlePoke} />
    </div>
  )
}
