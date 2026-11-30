import type { KeyboardEvent, MouseEvent, Ref } from 'react'
import { VIEW_H, VIEW_W } from './ukiLayout'
import { uki } from './ukiColors'
import {
  BEAK_PATH,
  BELLY_FLUFF,
  BODY_PATH,
  CHEST_SCALLOPS,
  EAR_LEFT_PATH,
  EAR_LEFT_STRIPE,
  EAR_RIGHT_PATH,
  EAR_RIGHT_STRIPE,
  EYE,
  FOREHEAD_MARKS,
  HEAD_PATH,
  PRIMARIES,
  TAIL_FEATHERS,
  WING_PATH,
  WING_SCALLOPS,
} from './ukiShapes'

type Props = {
  svgRef: Ref<SVGSVGElement>
  onPoke: (e: MouseEvent | KeyboardEvent) => void
}

// Soft, slightly transparent edge line: never a hard black stroke.
const LINE = { stroke: uki.feather, strokeOpacity: 0.5, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const ID = (name: string) => `uki-${name}`
const url = (name: string) => `url(#${ID(name)})`

function Eye({ side, cx }: { side: 'L' | 'R'; cx: number }) {
  const { r, y } = EYE
  return (
    <g clipPath={url(`eyeClip${side}`)}>
      <circle cx={cx} cy={y} r={r} fill={url('eye')} />
      <circle cx={cx} cy={y} r={r} fill={url('eyeShade')} />
      <g data-rig={`pupil${side}`}>
        <circle cx={cx} cy={y} r={18} fill={uki.pupil} />
        <circle cx={cx + 7} cy={y - 8} r={6} fill={uki.cream} />
        <circle cx={cx - 7} cy={y + 7} r={2.6} fill={uki.cream} opacity={0.7} />
      </g>
      <g data-rig={`lid${side}`} transform={`translate(0 ${-(2 * r + 6)})`}>
        <rect x={cx - r - 3} y={y - r - 3} width={2 * r + 6} height={2 * r + 6} fill={url('lid')} />
        <rect x={cx - r - 3} y={y + r - 5} width={2 * r + 6} height={4} fill={uki.feather} opacity={0.45} />
      </g>
    </g>
  )
}

/** One wing in its own coordinates (shoulder at the origin, pointing toward -x). Mirrored for the right. */
function Wing({ side }: { side: 'left' | 'right' }) {
  return (
    <g data-rig={`${side}Wing`}>
      <g data-rig={`${side}Outer`}>
        {PRIMARIES.map((f, i) => (
          <g key={i} data-rig={`${side}Feather${i}`}>
            <path d={f.d} fill={url('feather')} {...LINE} strokeWidth={1.6} />
            <path
              d={`M-148,2L${-148 - f.len * 0.9},2`}
              stroke={uki.feather}
              strokeOpacity={0.3}
              strokeWidth={1.4}
              strokeLinecap="round"
              fill="none"
            />
          </g>
        ))}
      </g>
      <path d={WING_PATH} fill={url('wing')} {...LINE} />
      <path d={WING_SCALLOPS} fill="none" stroke={uki.feather} strokeOpacity={0.45} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  )
}

/** Üki, drawn entirely in code: groups with their own pivots, animated by `ukiAnimator` + `ukiRig`. */
export function UkiArt({ svgRef, onPoke }: Props) {
  const { r, lx, rx, y } = EYE
  return (
    <svg
      ref={svgRef}
      className="uki"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      focusable="false"
    >
      <defs>
        <radialGradient id={ID('body')} cx="0.5" cy="0.62" r="0.62">
          <stop offset="0" stopColor={uki.cream} />
          <stop offset="0.55" stopColor={uki.featherMid} />
          <stop offset="1" stopColor={uki.feather} />
        </radialGradient>
        <radialGradient id={ID('head')} cx="0.5" cy="0.5" r="0.62">
          <stop offset="0" stopColor={uki.cream} />
          <stop offset="0.6" stopColor={uki.featherMid} />
          <stop offset="1" stopColor={uki.feather} />
        </radialGradient>
        <radialGradient id={ID('disc')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.55" stopColor={uki.cream} stopOpacity="0.95" />
          <stop offset="1" stopColor={uki.cream} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ID('wing')} cx="0.4" cy="0.5" r="0.65">
          <stop offset="0" stopColor={uki.cream} />
          <stop offset="0.5" stopColor={uki.featherMid} />
          <stop offset="1" stopColor={uki.feather} />
        </radialGradient>
        <linearGradient id={ID('feather')} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor={uki.featherMid} />
          <stop offset="0.5" stopColor={uki.feather} />
          <stop offset="0.88" stopColor={uki.feather} />
          <stop offset="1" stopColor={uki.cream} />
        </linearGradient>
        <linearGradient id={ID('tail')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={uki.feather} />
          <stop offset="0.7" stopColor={uki.featherMid} />
          <stop offset="1" stopColor={uki.cream} />
        </linearGradient>
        <linearGradient id={ID('ear')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={uki.featherMid} />
          <stop offset="0.6" stopColor={uki.feather} />
          <stop offset="1" stopColor={uki.feather} />
        </linearGradient>
        <radialGradient id={ID('eye')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={uki.warm} />
          <stop offset="0.5" stopColor={uki.eye} />
          <stop offset="1" stopColor={uki.eye} />
        </radialGradient>
        <radialGradient id={ID('eyeShade')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.62" stopColor={uki.feather} stopOpacity="0" />
          <stop offset="1" stopColor={uki.feather} stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id={ID('lid')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={uki.feather} />
          <stop offset="1" stopColor={uki.featherMid} />
        </linearGradient>
        <linearGradient id={ID('beak')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={uki.cream} />
          <stop offset="0.55" stopColor={uki.featherMid} />
          <stop offset="1" stopColor={uki.feather} />
        </linearGradient>
        <radialGradient id={ID('glass')} cx="0.5" cy="0.55" r="0.6">
          <stop offset="0" stopColor={uki.warm} />
          <stop offset="0.5" stopColor={uki.lantern} />
          <stop offset="1" stopColor={uki.eye} />
        </radialGradient>
        <radialGradient id={ID('halo')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={uki.lantern} stopOpacity="0.6" />
          <stop offset="0.45" stopColor={uki.lantern} stopOpacity="0.2" />
          <stop offset="1" stopColor={uki.lantern} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ID('chest')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={uki.lantern} stopOpacity="0.8" />
          <stop offset="1" stopColor={uki.lantern} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ID('grainFade')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.5" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={ID('bodyClip')}>
          <path d={BODY_PATH} />
        </clipPath>
        <clipPath id={ID('eyeClipL')}>
          <circle cx={lx} cy={y} r={r} />
        </clipPath>
        <clipPath id={ID('eyeClipR')}>
          <circle cx={rx} cy={y} r={r} />
        </clipPath>
        {/* Paper grain: fractal noise, thresholded into sparse specks, kept inside the soft ellipse it is drawn on. */}
        <filter id={ID('grain')} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix
            in="noise"
            type="matrix"
            values="0 0 0 0 0.54  0 0 0 0 0.48  0 0 0 0 0.42  0 0 0 -2.4 1.45"
            result="specks"
          />
          <feComposite in="specks" in2="SourceGraphic" operator="in" />
        </filter>
      </defs>

      {/* Light the lantern casts on the air around Üki (swings with the lantern) */}
      <g data-rig="glow">
        <circle cx={300} cy={520} r={330} fill={url('halo')} />
      </g>

      <g data-rig="float">
        {/* Tail: behind everything, fans out under the body */}
        <g data-rig="tail">
          {TAIL_FEATHERS.map((f, i) => (
            <g key={i} data-rig={`tail${i}`}>
              <path d={f.d} fill={url('tail')} {...LINE} strokeWidth={1.8} />
            </g>
          ))}
        </g>

        {/* Wings from the shoulders (the right wing is the left one mirrored) */}
        <g transform="translate(222 300)">
          <Wing side="left" />
        </g>
        <g transform="translate(378 300) scale(-1 1)">
          <Wing side="right" />
        </g>

        {/* Body: round and fluffy, scallops on the chest, warm light from the lantern */}
        <g data-rig="body">
          <path d={BODY_PATH} fill={url('body')} {...LINE} />
          <path d={CHEST_SCALLOPS} fill="none" stroke={uki.feather} strokeOpacity={0.5} strokeWidth={2.4} strokeLinecap="round" />
          <path d={BELLY_FLUFF} fill="none" stroke={uki.cream} strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />
          <g clipPath={url('bodyClip')}>
            <circle data-rig="chestGlow" cx={300} cy={440} r={120} fill={url('chest')} />
          </g>
          {/* Feet gripping the lantern string */}
          {[-1, 1].map((s) => (
            <g key={s} stroke={uki.featherMid} strokeWidth={7} strokeLinecap="round" fill="none">
              <path d={`M${300 + s * 14},424Q${300 + s * 22},438 ${300 + s * 13},448`} />
              <path d={`M${300 + s * 14},424Q${300 + s * 12},440 ${300 + s * 5},449`} />
              <path d={`M${300 + s * 14},424Q${300 + s * 28},434 ${300 + s * 24},446`} />
            </g>
          ))}
        </g>

        {/* Lantern on a short string, swings from the talons */}
        <g data-rig="lantern">
          <g transform="translate(300 448) scale(1.25) translate(-300 -448)">
          <path d="M300,448C299,462 301,474 300,488" stroke={uki.featherMid} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <circle cx={300} cy={520} r={74} fill={url('halo')} />
          <path d="M288,494Q300,482 312,494Z" fill={uki.feather} stroke={uki.feather} strokeOpacity={0.5} strokeWidth={2} strokeLinejoin="round" />
          <rect x={285} y={493} width={30} height={46} rx={9} fill={url('glass')} stroke={uki.feather} strokeOpacity={0.5} strokeWidth={2} />
          <ellipse data-rig="flame" cx={300} cy={518} rx={6} ry={11} fill={uki.warm} opacity={0.95} />
          <path d="M293,495V538M307,495V538" stroke={uki.feather} strokeOpacity={0.4} strokeWidth={1.4} />
          <rect x={287} y={537} width={26} height={8} rx={3} fill={uki.feather} stroke={uki.feather} strokeOpacity={0.5} strokeWidth={1.6} />
          </g>
        </g>

        {/* Head: big, with two long ear tufts and huge amber eyes */}
        <g data-rig="head">
          <g data-rig="leftEar">
            <path d={EAR_LEFT_PATH} fill={url('ear')} {...LINE} />
            <path d={EAR_LEFT_STRIPE} fill={uki.cream} opacity={0.6} />
          </g>
          <g data-rig="rightEar">
            <path d={EAR_RIGHT_PATH} fill={url('ear')} {...LINE} />
            <path d={EAR_RIGHT_STRIPE} fill={uki.cream} opacity={0.6} />
          </g>
          <path d={HEAD_PATH} fill={url('head')} {...LINE} />
          <path d={FOREHEAD_MARKS} fill="none" stroke={uki.feather} strokeOpacity={0.45} strokeWidth={2.2} strokeLinecap="round" />
          <circle cx={lx} cy={y + 2} r={60} fill={url('disc')} />
          <circle cx={rx} cy={y + 2} r={60} fill={url('disc')} />
          <g data-rig="eyes">
            <Eye side="L" cx={lx} />
            <Eye side="R" cx={rx} />
            <circle cx={lx} cy={y} r={r} fill="none" {...LINE} strokeWidth={3} />
            <circle cx={rx} cy={y} r={r} fill="none" {...LINE} strokeWidth={3} />
            {/* Soft brows */}
            <path d="M218,190Q248,180 286,206Q250,196 218,198Z" fill={uki.feather} opacity={0.5} />
            <path d="M382,190Q352,180 314,206Q350,196 382,198Z" fill={uki.feather} opacity={0.5} />
          </g>
          <path d={BEAK_PATH} fill={url('beak')} {...LINE} strokeWidth={2} />
          <path d="M294,252Q300,262 306,252" fill="none" stroke={uki.feather} strokeOpacity={0.45} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      </g>

      {/* Paper grain over Üki, very light */}
      <ellipse cx={300} cy={290} rx={285} ry={275} fill={url('grainFade')} filter={url('grain')} opacity={0.14} pointerEvents="none" />

      {/* Click target: a soft ellipse around the body and head */}
      <ellipse
        cx={300}
        cy={290}
        rx={150}
        ry={210}
        fill="transparent"
        data-rig="hit"
        role="button"
        tabIndex={0}
        aria-label="Üki, the guide owl. Activate to hear what he has to say."
        onClick={onPoke}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onPoke(e)
          }
        }}
      />
    </svg>
  )
}
