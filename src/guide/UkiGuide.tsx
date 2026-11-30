import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react'
import { litCount } from '../lantern/lanternStore'
import { getStage, openingLive, stageAtLeast, useStage } from '../opening/openingStore'
import { caseScreen } from '../scene/caseScreen'
import { CASES } from '../scene/layout'
import { caseHover } from '../scene/caseHover'
import { nearestCase } from '../scene/nearestCase'
import { screenLayout } from '../ui/screenLayout'
import type { Vec } from './motion/flight'
import { SPOT, spotForCamera, type GuideSpot } from './guideSpots'
import { wonderCount } from './idleRules'
import { lanternBoost } from './lanternGlow'
import { createAnimator, goTo, isSettled, poke, smile, stepAnimator, wonder, type Animator } from './ukiAnimator'
import { UkiArt } from './UkiArt'
import { baseScale, enterFrom, floorShadow, planTarget, type CaseRect, type Side } from './ukiLayout'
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
  const shadowRef = useRef<HTMLDivElement>(null)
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
    /** How many lanterns are lit: when it grows, one has just been lit and Üki is happy. */
    let lit = litCount()
    let wonders = wonderCount()
    svgRef.current?.style.setProperty('--uki-lantern', String(lanternBoost(lit)))

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const a = anim.current
      const rig = rigRef.current
      if (!a || !rig) return
      const dt = last ? (now - last) / 1000 : 1 / 60
      last = now

      const nowLit = litCount()
      if (nowLit > lit) smile(a)
      // Each lit case makes his lantern glow 15% brighter.
      if (nowLit !== lit) svgRef.current?.style.setProperty('--uki-lantern', String(lanternBoost(nowLit)))
      lit = nowLit
      // The visitor has been quiet for a while: a curious head tilt and a blink.
      if (wonderCount() !== wonders) {
        wonders = wonderCount()
        wonder(a)
      }

      const vp = { w: window.innerWidth, h: window.innerHeight }
      const unit = baseScale(vp)
      if (vp.w !== size.w || vp.h !== size.h) {
        size = vp
        sizeRig(rig, unit)
      }

      // What the visitor looks at: the case under the pointer, or the nearest one.
      const stage = getStage()
      const inHall = stage === 'hall'
      const hoverSide = caseSide(caseHover.id)
      const nearSide = nearestCase.distance < LOOK_RANGE ? caseSide(nearestCase.id) : 0
      const side: Side = inHall ? (hoverSide || nearSide) : 0

      // In the hall he hovers beside the case in front of the visitor (projected onto the screen).
      const facingId = nearestCase.id
      const rect: CaseRect | null = inHall && facingId && caseScreen[facingId]?.ahead ? caseScreen[facingId]! : null
      const target = planTarget({
        stage,
        doorOpen: openingLive.doorOpen,
        vp,
        subtitleTop: screenLayout.subtitleTop,
        hall: rect ? { caseId: facingId, rect } : null,
      })
      const isReduced = reduced.current
      if (target) goTo(a, target, isReduced)

      // Pupils follow the mouse; on touch they follow the case in front of the visitor.
      const ptr = pointer.current
      let look: Vec | null = null
      if (side !== 0 && (!ptr || ptr.touch)) look = { x: vp.w * (side < 0 ? 0.2 : 0.8), y: vp.h * 0.5 }
      else if (ptr) look = { x: ptr.x, y: ptr.y }

      const pose = stepAnimator(a, dt, {
        unit,
        look,
        attention: hoverSide,
        speaking: live.current.speaking,
        reduced: isReduced,
      })
      applyPose(rig, pose)

      // The soft round shadow / glow on the floor under him (hall only).
      const shadow = shadowRef.current
      if (shadow) {
        if (inHall && stageAtLeast(stage, 'hall')) {
          const sh = floorShadow(vp, pose, unit, rect)
          shadow.style.width = `${sh.w.toFixed(0)}px`
          shadow.style.height = `${sh.h.toFixed(0)}px`
          shadow.style.transform = `translate3d(${(sh.x - sh.w / 2).toFixed(1)}px, ${(sh.y - sh.h / 2).toFixed(1)}px, 0)`
          shadow.style.opacity = sh.opacity.toFixed(3)
        } else {
          shadow.style.opacity = '0'
        }
      }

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
      <div ref={shadowRef} className="uki-shadow" aria-hidden="true" />
      <UkiArt svgRef={svgRef} onPoke={handlePoke} />
    </div>
  )
}
