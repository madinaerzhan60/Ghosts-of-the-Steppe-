// A little paw print for the cub's signature, in a 100 x 100 box. One path, so the screen (SVG)
// and the saved picture (canvas Path2D) draw exactly the same shape.

/** An ellipse as an SVG path: centre, radii and a tilt in degrees. */
function ellipse(cx: number, cy: number, rx: number, ry: number, deg: number): string {
  const t = (deg * Math.PI) / 180
  const dx = rx * Math.cos(t)
  const dy = rx * Math.sin(t)
  const f = (v: number) => v.toFixed(2)
  return (
    `M${f(cx - dx)},${f(cy - dy)}` +
    `A${rx},${ry} ${deg} 1 0 ${f(cx + dx)},${f(cy + dy)}` +
    `A${rx},${ry} ${deg} 1 0 ${f(cx - dx)},${f(cy - dy)}Z`
  )
}

export const PAW_BOX = 100

export const PAW_PATH = [
  ellipse(50, 68, 23, 18, 0), // the pad
  ellipse(21, 44, 8, 11.5, -28),
  ellipse(38, 27, 8.5, 12, -10),
  ellipse(62, 27, 8.5, 12, 10),
  ellipse(79, 44, 8, 11.5, 28),
].join('')
