/**
 * A flag's "tone": the background colour for a colour-field card (the widget, Today's
 * specimen, the share card) and whether text on it should be white or ink.
 *
 * The background is the flag's biggest colour, skipping white and grey. Colours too bright
 * for white text are darkened until white reads clearly, unless they are light enough for
 * ink text, which is then used instead. Computed for every bundled flag by
 * tools/flag_signatures.mjs (flag-tones.json), so keep this free of imports and of
 * TypeScript-only syntax that Node can't strip.
 */

export interface FlagTone {
  /** Background colour, "#RRGGBB". */
  background: string;
  /** Text colour on it: white or ink. */
  text: 'white' | 'ink';
}

/** The app's ink (Tinctures.sable): the fallback background and the dark text colour. */
export const INK = '#141312';

function luminance(r: number, g: number, b: number): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const INK_LUMINANCE = luminance(0x12, 0x13, 0x16);
/** Big, bold text (names, the depth number) reads well from 3:1. */
const MIN_CONTRAST = 3;

const hex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('').toUpperCase();

/** Picks text for a colour, darkening the colour if neither white nor ink reads on it. */
export function toneForColour(r: number, g: number, b: number): FlagTone {
  const l = luminance(r, g, b);
  if (contrast(1, l) >= MIN_CONTRAST) return { background: hex(r, g, b), text: 'white' };
  if (contrast(l, INK_LUMINANCE) >= 4.5 && l > 0.35) return { background: hex(r, g, b), text: 'ink' };
  for (let f = 0.95; f > 0.2; f -= 0.05) {
    if (contrast(1, luminance(r * f, g * f, b * f)) >= MIN_CONTRAST) return { background: hex(r * f, g * f, b * f), text: 'white' };
  }
  return { background: INK, text: 'white' };
}

/** The tone of a flag image from its RGBA pixels (4 bytes per pixel). */
export function toneFromPixels(pixels: ArrayLike<number>, width: number, height: number): FlagTone {
  // Group pixels by coarse hue (12 steps of 30°) and lightness, skipping white and greys,
  // then average the biggest group so the result is a real colour from the flag.
  const groups = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < width * height * 4; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const saturation = max === 0 ? 0 : (max - min) / max;
    const dark = max < 56;
    if (!dark && saturation < 0.18) continue; // white and greys
    let key: number;
    if (dark) key = -1;
    else {
      let hue: number;
      if (max === r) hue = ((g - b) / (max - min)) * 60;
      else if (max === g) hue = ((b - r) / (max - min)) * 60 + 120;
      else hue = ((r - g) / (max - min)) * 60 + 240;
      if (hue < 0) hue += 360;
      key = Math.floor(((hue + 15) % 360) / 30) * 2 + (max > 160 ? 1 : 0);
    }
    const group = groups.get(key) ?? [0, 0, 0, 0];
    group[0] += r; group[1] += g; group[2] += b; group[3] += 1;
    groups.set(key, group);
  }
  let best: [number, number, number, number] | null = null;
  for (const group of groups.values()) if (!best || group[3] > best[3]) best = group;
  if (!best) return { background: INK, text: 'white' };
  return toneForColour(best[0] / best[3], best[1] / best[3], best[2] / best[3]);
}

/** Packed form for flag-tones.json: "RRGGBBw" or "RRGGBBi". */
export const encodeTone = (tone: FlagTone) => tone.background.slice(1) + (tone.text === 'white' ? 'w' : 'i');
export const decodeTone = (packed: string): FlagTone => ({ background: '#' + packed.slice(0, 6), text: packed[6] === 'i' ? 'ink' : 'white' });
