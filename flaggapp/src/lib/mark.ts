/**
 * The Niche Standard mark: the seven rings of the International Flag of Planet Earth, drawn
 * in pixels. One ring in the middle and six around it (one straight up), each passing near
 * the centre so they make a small six-petal flower there. Shared by the app (Brand.tsx) and
 * the icon maker (tools/make_icons.mjs), so keep it free of imports and of TypeScript-only
 * syntax that Node can't strip.
 */

/** Pixels on a `grid` × `grid` board: [x, y] from the top left. */
export function markPixels(grid = 56, spread = 0.9, stroke = 0.8): [number, number][] {
  const centre = grid / 2;
  // The six outer rings reach 47% of the board out from the middle.
  const radius = (grid * 0.47) / (1 + spread);
  const distance = radius * spread;
  const centres: [number, number][] = [[centre, centre]];
  for (let k = 0; k < 6; k++) {
    const angle = ((90 + 60 * k) * Math.PI) / 180;
    centres.push([centre + distance * Math.cos(angle), centre - distance * Math.sin(angle)]);
  }
  const pixels: [number, number][] = [];
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      if (centres.some(([cx, cy]) => Math.abs(Math.hypot(px - cx, py - cy) - radius) < stroke)) pixels.push([x, y]);
    }
  }
  return pixels;
}

/** An SVG path of the pixels, one rectangle per horizontal run. */
export function pixelPath(pixels: [number, number][]): string {
  const rows = new Map<number, number[]>();
  for (const [x, y] of pixels) {
    const row = rows.get(y) ?? [];
    row.push(x);
    rows.set(y, row);
  }
  let path = '';
  for (const [y, xs] of rows) {
    xs.sort((a, b) => a - b);
    let start = xs[0];
    let previous = xs[0];
    for (let i = 1; i <= xs.length; i++) {
      const x = xs[i];
      if (x === previous + 1) {
        previous = x;
        continue;
      }
      path += `M${start} ${y}h${previous - start + 1}v1h${-(previous - start + 1)}z`;
      start = x;
      previous = x;
    }
  }
  return path;
}
