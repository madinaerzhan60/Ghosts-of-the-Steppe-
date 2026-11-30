import { useEffect, useState } from 'react'
import App from './App'
import { LoadingScreen } from './loading/LoadingScreen'
import { preloadRemainingVideos } from './loading/preloader'

/** The loading screen first; the opening starts once everything is loaded (or after 15 s). */
export function Boot() {
  const [loaded, setLoaded] = useState(false)
  // The opening is on screen: fetch the other videos quietly, one at a time.
  useEffect(() => {
    if (loaded) preloadRemainingVideos()
  }, [loaded])
  return loaded ? <App /> : <LoadingScreen onDone={() => setLoaded(true)} />
}
