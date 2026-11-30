import { useEffect, useRef } from 'react'
import { createAnimator, poke, stepAnimator, type Animator } from './ukiAnimator'
import { OWL_H } from './ukiLayout'
import { UkiArt } from './UkiArt'
import { applyPose, collectRig, sizeRig, type Rig } from './ukiRig'
import './uki.css'

type Props = {
  /** Where the centre of Üki is, as a share of the window (0..1). */
  at: { x: number; y: number }
  /** His height on screen, px. */
  height: number
  /** Turns true once: a happy flap and ^ ^ eyes. */
  happy?: boolean
}

/**
 * A small Üki that just hovers with his lantern: the loading screen and the story interactions.
 * Same drawing and animator as the guide in the hall, but he stays where he is put.
 */
export function UkiBuddy({ at, height, happy = false }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const anim = useRef<Animator | null>(null)
  const live = useRef({ at, height })
  useEffect(() => {
    live.current = { at, height }
  })

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const rig: Rig = collectRig(svg)
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const place = () => ({ x: live.current.at.x * window.innerWidth, y: live.current.at.y * window.innerHeight })
    const a = createAnimator({ ...place(), k: 1, alpha: 1 })
    anim.current = a
    let raf = 0
    let last = 0
    let size = -1
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = last ? (now - last) / 1000 : 1 / 60
      last = now
      const unit = live.current.height / OWL_H
      if (unit !== size) {
        size = unit
        sizeRig(rig, unit)
      }
      const p = place()
      a.x = p.x
      a.y = p.y
      applyPose(rig, stepAnimator(a, dt, { unit, look: null, attention: 0, speaking: false, reduced }))
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      anim.current = null
    }
  }, [])

  useEffect(() => {
    if (happy && anim.current) poke(anim.current)
  }, [happy])

  return (
    <div className="uki-layer uki-buddy" aria-hidden="true">
      <UkiArt svgRef={svgRef} onPoke={() => undefined} />
    </div>
  )
}
