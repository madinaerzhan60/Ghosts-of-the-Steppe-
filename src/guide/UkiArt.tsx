import type { KeyboardEvent, MouseEvent, Ref } from 'react'
import { VIEW_H, VIEW_W } from './ukiLayout'
import { uki } from './ukiColors'
import {
  BEAK_PATH,
  BELLY_PATH,
  BLUSH,
  BODY_PATH,
  CHEST_SCALLOPS,
  EAR_LEFT_PATH,
  EAR_LEFT_STRIPE,
  EAR_RIGHT_PATH,
  EAR_RIGHT_STRIPE,
  EYE,
  FACE_DISC_PATH,
  FOREHEAD_MARKS,
  HEAD_PATH,
  LANTERN_PIVOT,
  LANTERN_SCALE,
  TAIL_FEATHERS,
  WING_LENGTH,
  WING_ROOT,
  COVERTS_INNER,
  COVERTS_OUTER,
  wingFanPath,
  happyEyePath,
} from './ukiShapes'

type Props = {
  svgRef: Ref<SVGSVGElement>
  onPoke: (e: MouseEvent | KeyboardEvent) => void
}

// Soft, slightly transparent edge line: never a hard black stroke.
const LINE = { stroke: uki.feather, strokeOpacity: 0.4, strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const ID = (name: string) => `uki-${name}`
const url = (name: string) => `url(#${ID(name)})`

/**
 * One big round eye: amber, a large dark pupil with two white highlights (big + small), looking a
 * little upward. The lid is face-coloured and stays out of sight while the eye is open. For happy
 * moments the open eye gives way to an upward curve (^).
 */
function Eye({ side, cx }: { side: 'L' | 'R'; cx: number }) {
  const { r, y } = EYE
  return (
    <g>
      <g data-rig={`open${side}`}>
        <g clipPath={url(`eyeClip${side}`)}>
          <circle cx={cx} cy={y} r={r} fill={url('eye')} />
          <circle cx={cx} cy={y} r={r} fill={url('eyeShade')} />
          <g data-rig={`pupil${side}`}>
            {/* Pupil sits a little high: a slight upward look. */}
            <circle cx={cx} cy={y - 3} r={23} fill={uki.pupil} />
            <circle cx={cx + 9} cy={y - 14} r={9} fill={uki.white} />
            <circle cx={cx - 9} cy={y + 6} r={4.2} fill={uki.white} opacity={0.95} />
          </g>
          <g data-rig={`lid${side}`} transform={`translate(0 ${-(2 * r + 6)})`}>
            <path
              d={`M${cx - r - 3},${y - r - 3}H${cx + r + 3}V${y + r - 6}Q${cx},${y + r + 8} ${cx - r - 3},${y + r - 6}Z`}
              fill={uki.face}
            />
            <path d={`M${cx - r - 3},${y + r - 6}Q${cx},${y + r + 8} ${cx + r + 3},${y + r - 6}`} fill="none" stroke={uki.feather} strokeOpacity={0.45} strokeWidth={2.4} strokeLinecap="round" />
          </g>
        </g>
        <circle cx={cx} cy={y} r={r} fill="none" stroke={uki.feather} strokeOpacity={0.3} strokeWidth={2.2} />
      </g>
      <path
        data-rig={`smile${side}`}
        d={happyEyePath(cx, y, r)}
        opacity={0}
        fill="none"
        stroke={uki.feather}
        strokeWidth={8}
        strokeLinecap="round"
      />
    </g>
  )
}

/**
 * One wing, a single continuous fan (no hand): root at the origin (hidden behind the body), opening
 * toward -x, with scalloped feather tips along the trailing edge and lighter covert feathers near
 * the root. The right wing is the left one mirrored. `ukiRig` re-draws the fan every frame so the
 * outer half can bend softly; the rest of the wing swings from the root.
 */
function Wing({ side }: { side: 'left' | 'right' }) {
  return (
    <g data-rig={`${side}Wing`}>
      <path data-rig={`${side}Fan`} d={wingFanPath(0)} fill={url('wing')} {...LINE} />
      <path d={COVERTS_OUTER} fill={url('covertOuter')} stroke={uki.feather} strokeOpacity={0.25} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={COVERTS_INNER} fill={url('covertInner')} stroke={uki.feather} strokeOpacity={0.2} strokeWidth={1.4} strokeLinejoin="round" />
    </g>
  )
}

/** Üki, drawn entirely in code: groups with their own pivots, animated by `ukiAnimator` + `ukiRig`. */
export function UkiArt({ svgRef, onPoke }: Props) {
  const { r, lx, rx, y } = EYE
  return (
    <svg ref={svgRef} className="uki" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} focusable="false">
      <defs>
        {/* Soft radial shading: light from the upper middle, a little darker at the edges. */}
        <radialGradient id={ID('body')} cx="0.5" cy="0.4" r="0.7">
          <stop offset="0" stopColor={uki.bodyLight} />
          <stop offset="0.55" stopColor={uki.body} />
          <stop offset="1" stopColor={uki.wing} />
        </radialGradient>
        <radialGradient id={ID('head')} cx="0.5" cy="0.38" r="0.68">
          <stop offset="0" stopColor={uki.bodyLight} />
          <stop offset="0.6" stopColor={uki.body} />
          <stop offset="1" stopColor={uki.wing} />
        </radialGradient>
        <radialGradient id={ID('belly')} cx="0.5" cy="0.4" r="0.65">
          <stop offset="0" stopColor={uki.face} />
          <stop offset="0.7" stopColor={uki.cream} />
          <stop offset="1" stopColor={uki.cream} stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id={ID('disc')} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor={uki.face} />
          <stop offset="0.75" stopColor={uki.face} />
          <stop offset="1" stopColor={uki.cream} />
        </radialGradient>
        {/* Wings: slightly darker than the body, the feather tips darker still (centred on the root). */}
        <radialGradient id={ID('wing')} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={WING_LENGTH + 6}>
          <stop offset="0" stopColor={uki.wing} />
          <stop offset="0.55" stopColor={uki.wing} />
          <stop offset="1" stopColor={uki.wingTip} />
        </radialGradient>
        <radialGradient id={ID('covertOuter')} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="104">
          <stop offset="0" stopColor={uki.wingEdge} stopOpacity="0.55" />
          <stop offset="1" stopColor={uki.wingEdge} stopOpacity="0.95" />
        </radialGradient>
        <radialGradient id={ID('covertInner')} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="70">
          <stop offset="0" stopColor={uki.cream} stopOpacity="0.55" />
          <stop offset="1" stopColor={uki.cream} stopOpacity="0.9" />
        </radialGradient>
        <linearGradient id={ID('tail')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={uki.wing} />
          <stop offset="0.7" stopColor={uki.wing} />
          <stop offset="1" stopColor={uki.wingEdge} />
        </linearGradient>
        {/* Ear tufts: the body brown with darker tips. */}
        <linearGradient id={ID('ear')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={uki.body} />
          <stop offset="0.5" stopColor={uki.body} />
          <stop offset="1" stopColor={uki.tuftTip} />
        </linearGradient>
        <radialGradient id={ID('eye')} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor={uki.warm} stopOpacity="0.55" />
          <stop offset="0.5" stopColor={uki.eye} />
          <stop offset="1" stopColor={uki.eye} />
        </radialGradient>
        <radialGradient id={ID('eyeShade')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.7" stopColor={uki.feather} stopOpacity="0" />
          <stop offset="1" stopColor={uki.feather} stopOpacity="0.35" />
        </radialGradient>
        <linearGradient id={ID('beak')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={uki.beak} />
          <stop offset="1" stopColor={uki.beak} />
        </linearGradient>
        <radialGradient id={ID('glass')} cx="0.5" cy="0.55" r="0.6">
          <stop offset="0" stopColor={uki.warm} />
          <stop offset="0.5" stopColor={uki.lantern} />
          <stop offset="1" stopColor={uki.eye} />
        </radialGradient>
        {/* The only glow left: a small one around the lantern. */}
        <radialGradient id={ID('halo')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={uki.lantern} stopOpacity="0.6" />
          <stop offset="0.45" stopColor={uki.lantern} stopOpacity="0.2" />
          <stop offset="1" stopColor={uki.lantern} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ID('chest')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={uki.lantern} stopOpacity="0.7" />
          <stop offset="1" stopColor={uki.lantern} stopOpacity="0" />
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
      </defs>

      {/* (No big halo behind Üki any more: the rig part stays, empty, for the lantern's swing.) */}
      <g data-rig="glow" />

      <g data-rig="float">
        {/* Tail: three short rounded feathers behind the body */}
        <g data-rig="tail">
          {TAIL_FEATHERS.map((f, i) => (
            <g key={i} data-rig={`tail${i}`}>
              <path d={f.d} fill={url('tail')} {...LINE} strokeWidth={1.8} />
            </g>
          ))}
        </g>

        {/* Wings first, so the body and head sit on top of the roots (the roots are hidden behind the body) */}
        <g transform={`translate(${WING_ROOT.left.x} ${WING_ROOT.left.y})`}>
          <Wing side="left" />
        </g>
        <g transform={`translate(${WING_ROOT.right.x} ${WING_ROOT.right.y}) scale(-1 1)`}>
          <Wing side="right" />
        </g>

        {/* Body: a small soft egg with a cream belly with scalloped edges */}
        <g data-rig="body">
          <path d={BODY_PATH} fill={url('body')} {...LINE} />
          <path d={BELLY_PATH} fill={url('belly')} stroke={uki.feather} strokeOpacity={0.18} strokeWidth={1.6} strokeLinejoin="round" />
          <path d={CHEST_SCALLOPS} fill="none" stroke={uki.body} strokeOpacity={0.4} strokeWidth={2.2} strokeLinecap="round" />
          <g clipPath={url('bodyClip')}>
            <circle data-rig="chestGlow" cx={300} cy={460} r={90} fill={url('chest')} />
          </g>
          {/* Two tiny round toes holding the lantern string */}
          {[-1, 1].map((s) => (
            <circle key={s} cx={300 + s * 13} cy={477} r={8.5} fill={uki.beak} stroke={uki.feather} strokeOpacity={0.35} strokeWidth={1.6} />
          ))}
        </g>

        {/* Lantern on a short string, swings from the toes. Its own small glow is the only one. */}
        <g data-rig="lantern">
          <g
            className="uki-lantern"
            transform={`translate(${LANTERN_PIVOT.x} ${LANTERN_PIVOT.y}) scale(${LANTERN_SCALE}) translate(-300 -448)`}
          >
            <path d="M300,448C299,462 301,474 300,488" stroke={uki.feather} strokeOpacity={0.7} strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <circle cx={300} cy={520} r={74} fill={url('halo')} />
            <path d="M288,494Q300,482 312,494Z" fill={uki.feather} stroke={uki.feather} strokeOpacity={0.5} strokeWidth={2} strokeLinejoin="round" />
            <rect x={285} y={493} width={30} height={46} rx={9} fill={url('glass')} stroke={uki.feather} strokeOpacity={0.5} strokeWidth={2} />
            <ellipse data-rig="flame" cx={300} cy={518} rx={6} ry={11} fill={uki.warm} opacity={0.95} />
            <path d="M293,495V538M307,495V538" stroke={uki.feather} strokeOpacity={0.4} strokeWidth={1.4} />
            <rect x={287} y={537} width={26} height={8} rx={3} fill={uki.feather} stroke={uki.feather} strokeOpacity={0.5} strokeWidth={1.6} />
          </g>
        </g>

        {/* Head: big and round, short soft ear tufts, a heart-shaped face, huge friendly eyes */}
        <g data-rig="head">
          <g data-rig="leftEar">
            <path d={EAR_LEFT_PATH} fill={url('ear')} {...LINE} />
            <path d={EAR_LEFT_STRIPE} fill={uki.bodyLight} opacity={0.55} />
          </g>
          <g data-rig="rightEar">
            <path d={EAR_RIGHT_PATH} fill={url('ear')} {...LINE} />
            <path d={EAR_RIGHT_STRIPE} fill={uki.bodyLight} opacity={0.55} />
          </g>
          <path d={HEAD_PATH} fill={url('head')} {...LINE} />
          <path d={FOREHEAD_MARKS} fill="none" stroke={uki.feather} strokeOpacity={0.3} strokeWidth={2.2} strokeLinecap="round" />
          <path d={FACE_DISC_PATH} fill={url('disc')} stroke={uki.feather} strokeOpacity={0.15} strokeWidth={1.6} strokeLinejoin="round" />
          {BLUSH.map((b, i) => (
            <ellipse key={i} cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill={uki.blush} opacity={0.4} />
          ))}
          <g data-rig="eyes">
            <Eye side="L" cx={lx} />
            <Eye side="R" cx={rx} />
          </g>
          <path d={BEAK_PATH} fill={url('beak')} stroke={uki.feather} strokeOpacity={0.3} strokeWidth={1.8} strokeLinejoin="round" />
        </g>
      </g>

      {/* Click target: a soft ellipse around the body and head */}
      <ellipse
        cx={300}
        cy={290}
        rx={140}
        ry={225}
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
