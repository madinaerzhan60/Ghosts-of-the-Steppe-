import { useEffect, useRef } from 'react'
import { REDUCED_MOTION } from '../../config/quality'
import { chapterLive, titleElapsed } from '../chapterLive'
import { titleFrameSkippable } from '../chapterTimeline'

/**
 * The chapter title over a 2D scene (SPRING ... WINTER). It follows the same clock as the story's
 * title timer (`chapterTimeline`): fades in, holds 1.5 s, fades out; a skip fades it out in 0.6 s
 * from wherever it is, with no jump. Reduced motion uses the plain fade of that timeline.
 */
export function StoryTitle({ text }: { text: string }) {
  const el = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const f = titleFrameSkippable(titleElapsed(), chapterLive.skipAt, REDUCED_MOTION)
      const opacity = REDUCED_MOTION ? f.fade : f.gather * (1 - f.dissolve)
      if (el.current) {
        el.current.style.opacity = String(opacity)
        // A very slow settle while it appears (none with reduced motion).
        el.current.style.letterSpacing = REDUCED_MOTION ? '0.28em' : `${0.5 - 0.22 * f.gather}em`
      }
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
