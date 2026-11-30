import { PAW_BOX, PAW_PATH } from './pawPrint'

/** The cub's paw-print signature. */
export function PawSignature() {
  return (
    <svg className="pc-paw" viewBox={`0 0 ${PAW_BOX} ${PAW_BOX}`} aria-label="Paw print signature" role="img">
      <path d={PAW_PATH} />
    </svg>
  )
}
