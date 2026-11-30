import type { PostcardData } from './postcardModel'
import { PawSignature } from './PawSignature'
import { UkiSeal } from './UkiSeal'

/** The back: cream paper, the cub's letter and paw print, Üki's wax seal, the date and the address. */
export function PostcardBack({ data }: { data: PostcardData }) {
  return (
    <div className="pc-paper">
      <div className="pc-letter">
        <p className="pc-dear">{data.letter.salutation}</p>
        {data.letter.paragraphs.map((p) => (
          <p key={p} className="pc-line">
            {p}
          </p>
        ))}
        <PawSignature />
      </div>
      <div className="pc-side">
        <UkiSeal />
        <p className="pc-footer">{data.footer}</p>
        {data.url && <p className="pc-url">{data.url}</p>}
      </div>
    </div>
  )
}
