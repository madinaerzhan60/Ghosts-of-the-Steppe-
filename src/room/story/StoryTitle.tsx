import { useEffect, useRef } from 'react'
import { REDUCED_MOTION } from '../../config/quality'
import { chapterLive, titleElapsed } from '../chapterLive'
import { titleFrameSkippable } from '../chapterTimeline'

/**
 * The chapter title over a 2D scene (SPRING ... WINTER): cream letters with a soft shadow, in the
 * upper third, no box behind them. It follows the story's title timer (`chapterTimeline`): fades in
 * 0.8 s, holds 1.6 s, fades out 0.8 s; a skip fades it out in 0.6 s from wherever it is, with no jump.
 */
export function StoryTitle({ text }: { text: string }) {
  const el = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const f = titleFrameSkippable(titleElapsed(), chapterLive.skipAt, REDUCED_MOTION)
      const opacity = REDUCED_MOTION ? f.fade : f.gather * (1 - f.dissolve)
      if (el.current) el.current.style.opacity = String(opacity)
    }
    frame()
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <p ref={el} className="story-title" aria-hidden="true" style={{ opacity: 0 }}>
      {text}
    </p>
  )
}
