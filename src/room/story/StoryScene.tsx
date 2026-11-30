import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { LIGHT_MODE } from '../../config/quality'
import { animalColor } from '../../content/animalColor'
import { ambienceFor } from './ambience'
import { releaseAmbient, resumeAmbientIfWanted, setAmbience } from './ambientSound'
import { FIRST_SCENE } from './kazakhstanMap'
import { SoundToggle } from './SoundToggle'
import { StoryMap } from './StoryMap'
import { StoryVideo } from './StoryVideo'
import { keepOnly, loadScene } from './storyAssets'
import { firstLayer, pushScene, settleScene } from './sceneStack'
import { StoryLayer } from './StoryLayer'
import { KIND_BY_SEASON, MAX_PARTICLES } from './particles'
import { MAX_DPR } from './storyMotion'
import { StoryParticles } from './StoryParticles'
import type { Story } from './storyScenes'
import './story.css'

/**
 * The stories as full-screen illustrated scenes: a WebGL plane per picture (breathing 1.0 -> 1.03),
 * crossfading in 1.2 s, and a plain HTML <video> above it for scenes that have one, with season
 * particles on top and a darker, colder look for harmful (A) scenes. Also here: the small map on an
 * animal's first scene and the sound switch with its ambient sound. Only the scene on screen and the next ones are loaded.
 * The story's text and cards go in `children`, above the picture.
 */
export function StoryScene({ story, blurred = false, children }: { story: Story; /** Blur and darken the picture (a card is on top). */ blurred?: boolean; children?: ReactNode }) {
  const { id, season, bad, next } = story
  const particles = story.particles !== undefined ? story.particles : season ? KIND_BY_SEASON[season] : null

  // A new scene goes on top of the stack and fades in; the ones below stay until it has.
  // Layers (and their <video>) are keyed by scene id: nothing remounts while the scene stays.
  const [layers, setLayers] = useState(() => firstLayer(id))
  const stacked = pushScene(layers, id)
  if (stacked !== layers) setLayers(stacked)
  const settle = useCallback((sceneId: string) => setLayers((s) => settleScene(s, sceneId)), [])

  // Keep the scenes on screen and the next ones; let go of the rest. Warm up the next ones.
  const layerCount = stacked.length
  const wanted = [...stacked.map((l) => l.id), ...next].join('|')
  useEffect(() => {
    const ids = wanted.split('|').filter(Boolean)
    keepOnly(new Set(ids))
    for (const n of ids.slice(layerCount)) loadScene(n).catch(() => undefined)
  }, [wanted, layerCount])

  // Ambient sound: follows the scene on screen (off until the visitor turns it on).
  useEffect(() => {
    resumeAmbientIfWanted()
    return releaseAmbient
  }, [])
  useEffect(() => setAmbience(ambienceFor(id)), [id])
  const mapAnimal = FIRST_SCENE[id]

  return (
    <div className={`story${bad ? ' is-bad' : ''}${blurred ? ' is-blurred' : ''}`} data-scene={id}>
      <Canvas
        flat
        frameloop="always"
        dpr={LIGHT_MODE ? 1 : [1, MAX_DPR]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        className="story__canvas"
      >
        {stacked.map((layer) => (
          <StoryLayer key={layer.id} id={layer.id} instant={layer.instant} onSettled={() => settle(layer.id)} />
        ))}
      </Canvas>
      <div className="story__videos">
        {stacked.map((layer, i) => (
          <StoryVideo key={layer.id} id={layer.id} top={i === stacked.length - 1} />
        ))}
      </div>
      <div className="story__tint" />
      <div className="story__vignette" />
      <StoryParticles kind={particles} max={story.maxParticles ?? MAX_PARTICLES} />
      <div className="story__shade" />
      {mapAnimal && !blurred && <StoryMap key={mapAnimal} animalId={mapAnimal} color={animalColor(mapAnimal)} />}
      <SoundToggle />
      {children}
    </div>
  )
}
