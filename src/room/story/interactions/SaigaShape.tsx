/** A simple saiga silhouette (round body, long thin legs, the big hanging nose), facing right. */
export function SaigaShape({ flip }: { flip: boolean }) {
  return (
    <svg viewBox="0 0 120 80" width="100%" height="100%" aria-hidden="true" focusable="false">
      <g transform={flip ? 'translate(120 0) scale(-1 1)' : undefined} fill="currentColor">
        <ellipse cx="52" cy="38" rx="30" ry="14" />
        <path d="M76 32 Q88 18 98 22 L108 28 Q112 34 108 40 Q104 46 96 44 L88 42 Q80 44 78 38Z" />
        <path d="M94 22 L92 10 L96 11 L98 22Z" />
        <path className="story-run__leg story-run__leg--a" d="M32 46 L28 74 L32 74 L38 48Z" />
        <path className="story-run__leg story-run__leg--b" d="M44 48 L42 74 L46 74 L50 48Z" />
        <path className="story-run__leg story-run__leg--b" d="M62 48 L66 74 L70 74 L68 48Z" />
        <path className="story-run__leg story-run__leg--a" d="M72 46 L80 72 L84 71 L78 44Z" />
        <path d="M24 34 Q18 32 18 38 Q22 40 26 42Z" />
      </g>
    </svg>
  )
}
