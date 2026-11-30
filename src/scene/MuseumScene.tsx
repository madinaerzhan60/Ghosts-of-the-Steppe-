import { Color } from 'three'
import { LanternDirector } from '../lantern/LanternDirector'
import { AtmosphereByPlace } from '../opening/AtmosphereByPlace'
import { OpeningWorld } from '../opening/OpeningWorld'
import { palette } from '../theme/palette'
import { CameraRig } from './CameraRig'
import { Corridor } from './Corridor'
import { DisplayCase } from './DisplayCase'
import { FinaleWindow } from './FinaleWindow'
import { Moonlight } from './Moonlight'
import { CASES } from './layout'
import './models' // starts preloading the GLB files

// Fog is the shadow blue tinted toward the teal fog, so the far end dissolves
// into a soft blue-teal haze instead of black.
const fogColor = new Color(palette.background).lerp(new Color(palette.fog), 0.16)

export function MuseumScene() {
  return (
    <>
      <color attach="background" args={[palette.background]} />
      <fogExp2 attach="fog" args={[fogColor, 0.03]} />
      <ambientLight color={palette.ridgeFar} intensity={0.2} />
      <Moonlight />
      <AtmosphereByPlace />

      <group>
        <CameraRig />
        <LanternDirector />
        <OpeningWorld />
        <Corridor />
        <FinaleWindow />
        {CASES.map((def) => (
          <DisplayCase key={def.id} def={def} />
        ))}
      </group>
    </>
  )
}
