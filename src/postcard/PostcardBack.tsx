import { POSTCARD } from '../content/script'
import type { PostcardData } from './postcardModel'
import { PawSignature } from './PawSignature'
import { UkiSeal } from './UkiSeal'

/** The back: cream paper, the cub's letter, its paw print and the line of hope, Üki's wax seal, the camera trap photo (if taken), the date and the address. */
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
        <p className="pc-hope">{data.letter.hope}</p>
      </div>
      <div className="pc-side">
        <UkiSeal />
        {data.trapPhoto && (
          <figure className="pc-trap">
            <img src={data.trapPhoto} alt={POSTCARD.trapAlt} draggable={false} />
          </figure>
        )}
        <p className="pc-footer">{data.footer}</p>
        {data.url && <p className="pc-url">{data.url}</p>}
      </div>
    </div>
  )
}
