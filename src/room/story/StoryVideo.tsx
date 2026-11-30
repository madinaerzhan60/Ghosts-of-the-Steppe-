import { useEffect, useRef, useState } from 'react'
import { loadScene } from './storyAssets'

/**
 * The video of one scene, as a plain HTML <video> element: object-fit: cover, nothing else.
 * No WebGL texture, no zoom, no lean, no parallax, and no transform or animation on the video
 * itself (see story.css). It shows once it really plays, over the picture of the same scene, and
 * fades away when a newer scene is on top. Only the wrapper's opacity changes.
 */
export function StoryVideo({ id, top }: { id: string; /** The newest scene: shown. Older ones fade away. */ top: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    let alive = true
    let cleanup: (() => void) | undefined
    loadScene(id)
      .then(({ video }) => {
        const holder = box.current
        if (!alive || !video || !holder) return
        holder.appendChild(video)
        const show = () => setPlaying(true)
        video.addEventListener('playing', show)
        if (video.readyState >= 3 && !video.paused) show()
        video.play().catch(() => undefined) // autoplay blocked: the picture simply stays
        cleanup = () => {
          video.removeEventListener('playing', show)
          video.pause()
          video.remove()
        }
      })
      .catch(() => undefined)
    return () => {
      alive = false
      cleanup?.()
      setPlaying(false)
    }
  }, [id])

  return <div ref={box} className={playing && top ? 'story-video is-on' : 'story-video'} aria-hidden="true" />
}
