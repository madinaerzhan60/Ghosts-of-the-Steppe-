import { palette } from '../theme/palette'
import { surfaces } from '../theme/surfaces'
import { Floor } from './Floor'
import { HallBloom } from './HallBloom'
import { paintings, pendantZ, WINDOW_Z } from './hallDecor'
import { CORRIDOR, HALF_WIDTH } from './layout'
import { Painting } from './Painting'
import { PendantLamp } from './PendantLamp'
import { Runner } from './Runner'
import { TallWindow } from './TallWindow'
import { VelvetCurtain } from './VelvetCurtain'
import { Wainscot } from './Wainscot'
import { Wall } from './Wall'

const { length, width, height } = CORRIDOR
const midZ = -length / 2
const PAINTINGS = paintings()
const PENDANTS = pendantZ()

/**
 * The hall: wallpapered walls over a dark wood wainscot, a parquet floor with a runner down the middle,
 * the animals' story paintings in gold frames, brass pendant lamps, and tall windows with cold moonlight
 * on the left. The finale window at the end hides behind a velvet curtain.
 */
export function Corridor() {
  return (
    <group>
      <Floor />
      <Runner />
      <HallBloom />

      {/* Ceiling: deep blue */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, height, midZ]}>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color={surfaces.wall} emissive={surfaces.wall} emissiveIntensity={0.4} roughness={1} />
      </mesh>

      {/* Left wall (faces +x) */}
      <Wall rotation={[0, Math.PI / 2, 0]} position={[-HALF_WIDTH, height / 2, midZ]} width={length} height={height} />
      {/* Right wall (faces -x) */}
      <Wall rotation={[0, -Math.PI / 2, 0]} position={[HALF_WIDTH, height / 2, midZ]} width={length} height={height} />
      {/* Far end wall (faces +z) */}
      <Wall position={[0, height / 2, -length]} width={width} height={height} />
      {/* No start wall: the museum facade (opening/MuseumExterior) closes the hall, with the doors. */}

      <Wainscot />
      {PAINTINGS.map((p) => (
        <Painting key={p.url} def={p} />
      ))}
      {WINDOW_Z.map((z) => (
        <TallWindow key={z} z={z} />
      ))}
      {/* Cool moonlight coming in through the windows on the left */}
      <directionalLight position={[-6, 5, 0]} color={palette.moon} intensity={0.35} />
      {PENDANTS.map((z, i) => (
        <PendantLamp key={z} z={z} seed={i * 1.7} />
      ))}
      <VelvetCurtain z={-length + 0.5} />
    </group>
  )
}
