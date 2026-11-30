import { SEAL_BOX, WAX_SEAL_MARKUP } from './waxSeal.ts'

/** Üki's wax seal (drawn in code), turned -8 degrees by the CSS. */
export function UkiSeal() {
  return (
    <svg
      className="pc-seal"
      viewBox={`0 0 ${SEAL_BOX} ${SEAL_BOX}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: WAX_SEAL_MARKUP }}
    />
  )
}
