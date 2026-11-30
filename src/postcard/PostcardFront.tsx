import { POSTCARD } from '../content/script'
import { FINALE_IMAGE } from './postcardImage'
import type { PostcardData } from './postcardModel'

const STAMP_NAMES = { tiger: 'Turan tiger', leopard: 'Snow leopard', saiga: 'Saiga', seal: 'Caspian seal' } as const

/** The front: the finale picture with a soft vignette, the name, the ending's title, four stamps. */
export function PostcardFront({ data }: { data: PostcardData }) {
  return (
    <>
      <img className="pc-picture" src={FINALE_IMAGE} alt="" draggable={false} />
      <div className="pc-vignette" />
      <p className="pc-name">{data.name || POSTCARD.game}</p>
      <p className="pc-title">{data.title}</p>
      <ul className="pc-stamps">
        {data.stamps.map((s) => (
          <li key={s.id} className={s.lit ? 'is-lit' : undefined} style={{ ['--glow' as string]: s.color }}>
            <img src={s.src} alt={`${STAMP_NAMES[s.id]} stamp${s.lit ? '' : ' (not lit)'}`} draggable={false} />
          </li>
        ))}
      </ul>
      <p className="pc-front-note">{data.frontNote}</p>
    </>
  )
}
