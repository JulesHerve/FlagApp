/**
 * The Flag Hunter mark: a flag flying in Or, with the emblem of the International Flag of
 * Planet Earth (Oskar Pernefeldt, public domain) in Sable: seven rings, one in the middle
 * and six around it, woven over and under each other so they make a flower in the centre.
 * The rings follow the official drawing on Wikimedia Commons
 * (File:International_Flag_of_Planet_Earth.svg), in its 1200 × 800 units.
 *
 * Shared by the app (Brand.tsx) and the icon maker (tools/make_icons.mjs), so keep it free of
 * imports and of TypeScript-only syntax that Node can't strip.
 */

/** The mark's drawing box, as in the official flag: 1200 × 800 (3:2), centred on 0, 0. */
export const MARK_W = 1200;
export const MARK_H = 800;
export const MARK_VIEWBOX = '-600 -400 1200 800';

/** Top and bottom of the flag before the wave. */
const FLAG_TOP = -360;
const FLAG_BOTTOM = 360;

/**
 * How far the flag's top and bottom edges are lowered (+) or raised (−) at `x` (−600…600),
 * so it reads as flying: high at the hoist and the fly, dipping just left of the middle.
 */
export function flagWave(x: number): number {
  return 38 * Math.cos(2 * Math.PI * ((x + 600) / MARK_W - 0.42));
}

const round = (n: number) => Math.round(n * 10) / 10;

/** The flag's outline as an SVG path: straight sides, wavy top and bottom. */
export function flagPath(steps = 48): string {
  const xs = Array.from({ length: steps + 1 }, (_, i) => -600 + (MARK_W * i) / steps);
  const top = xs.map((x) => `${round(x)} ${round(FLAG_TOP + flagWave(x))}`);
  const bottom = [...xs].reverse().map((x) => `${round(x)} ${round(FLAG_BOTTOM + flagWave(x))}`);
  return `M${top.join('L')}L${bottom.join('L')}Z`;
}

// The official emblem: ring radius, the wide stroke in the flag's colour that makes the gaps
// where one ring passes under another, and the ring's own line.
const R = 145.663293;
const GAP = 39.030362;
const LINE = 17.346827;
/** The emblem is drawn a little smaller than on the official flag, and sits on the wave. */
const EMBLEM_SCALE = 0.92;

const CLIPS: Record<string, string> = {
  o: 'M0,-200V200H200V-200zM-200,-200V200H-100V-200z',
  h: 'M-200,-200H200V50H-200z',
  i1: 'M0,0 -200,-150V150z',
  i2: 'M0,0 -200,-200V200z',
  l1: 'M0,0 -50,-200H-200V150z',
  l2: 'M0,0V-200H-200V200z',
};

/**
 * The emblem as SVG: rings in `ringColour`, with gaps in `gapColour` (the flag's colour)
 * where they pass under each other. IDs are prefixed with `id` so several marks can share a
 * document.
 */
export function emblemSvg(ringColour: string, gapColour: string, id = 'fh'): string {
  const ring = (stroke: string, width: number, clip?: string) =>
    `<circle r="${R}" fill="none" stroke="${stroke}" stroke-width="${width}"${clip ? ` clip-path="url(#${id}-${clip})"` : ''}/>`;
  const gap = (clip?: string) => ring(gapColour, GAP, clip);
  const line = (clip?: string) => ring(ringColour, LINE, clip);
  const defs = `<defs>${Object.entries(CLIPS).map(([key, d]) => `<clipPath id="${id}-${key}"><path d="${d}"/></clipPath>`).join('')}</defs>`;
  const outer = (angle: number) => `<g transform="rotate(${angle}) translate(${R} 0)">${gap('o')}${line()}</g>`;
  const last = (mirror: boolean) =>
    `<g transform="${mirror ? 'scale(-1 1) ' : ''}rotate(120) translate(${R} 0)">${gap('l1')}${line('l2')}</g>`;
  const body = [
    outer(0), outer(-60), outer(60), outer(120), outer(180), outer(240),
    `<g>${gap('h')}${line()}</g>`,
    `<g transform="translate(${R} 0)">${gap('i1')}${line('i2')}</g>`,
    last(false),
    last(true),
  ].join('');
  return `${defs}<g transform="translate(0 ${round(flagWave(0) * 0.5)}) scale(${EMBLEM_SCALE})">${body}</g>`;
}

/** The whole mark (flag and emblem) as SVG elements in the mark's box. */
export function markSvg(flagColour: string, ringColour: string, id = 'fh'): string {
  return `<path d="${flagPath()}" fill="${flagColour}"/>${emblemSvg(ringColour, flagColour, id)}`;
}
