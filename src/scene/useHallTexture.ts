import { useEffect, useState } from 'react'
import { hallTexture, onHallTexture } from './hallTextures'

/** A shared hall texture and its aspect (width / height); re-renders once the picture has arrived. */
export function useHallTexture(url: string) {
  const entry = hallTexture(url)
  const [, setReady] = useState(entry.ready)
  useEffect(() => {
    if (entry.ready) return
    return onHallTexture(() => {
      if (entry.ready) setReady(true)
    })
  }, [entry])
  return entry
}
