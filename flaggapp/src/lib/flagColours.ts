/**
 * Colour signatures for matching a photo of a flag against the bundled flags.
 *
 * Not real image recognition: a signature is the share of each basic flag colour, plus the
 * main colour of each cell of a 3 × 3 grid (which tells Italy from Hungary). A photo's
 * signature is compared with every flag's to suggest the likeliest matches; the player picks
 * the right one. Shared by the app and tools/flag_signatures.mjs, so keep it free of imports
 * and of TypeScript-only syntax that Node can't strip (enums, namespaces).
 */

export const COLOUR_NAMES = ['white', 'black', 'red', 'orange', 'yellow', 'green', 'light blue', 'blue', 'purple'] as const;
const BINS = COLOUR_NAMES.length;
export const GRID = 3;
/** Signatures are computed on images scaled to this size (a typical 3:2 flag). */
export const SAMPLE_WIDTH = 48;
export const SAMPLE_HEIGHT = 32;

export interface ColourSignature {
  /** Share of each colour, summing to about 1. */
  histogram: number[];
  /** The main colour of each grid cell, row by row. */
  grid: number[];
}

/** Sorts a pixel into one of the basic flag colours, tolerant of lighting. */
export function colourBin(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const value = max / 255;
  const saturation = max === 0 ? 0 : (max - min) / max;
  if (value < 0.22) return 1; // black
  if (saturation < 0.22) return value > 0.5 ? 0 : 1; // white or black (greys split by lightness)
  let hue: number;
  if (max === r) hue = ((g - b) / (max - min)) * 60;
  else if (max === g) hue = ((b - r) / (max - min)) * 60 + 120;
  else hue = ((r - g) / (max - min)) * 60 + 240;
  if (hue < 0) hue += 360;
  if (hue < 14 || hue >= 300) return 2; // red, crimson, maroon, pink
  if (hue < 38) return 3; // orange
  if (hue < 68) return 4; // yellow, gold
  if (hue < 165) return 5; // green
  if (hue < 255) return hue < 195 || (value > 0.72 && saturation < 0.6) ? 6 : 7; // light blue or blue
  return 8; // purple
}

/** A signature from RGBA pixels (4 bytes per pixel, row by row). */
export function signatureFromPixels(pixels: ArrayLike<number>, width: number, height: number): ColourSignature {
  const histogram = new Array<number>(BINS).fill(0);
  const cells = Array.from({ length: GRID * GRID }, () => new Array<number>(BINS).fill(0));
  let counted = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (pixels[i + 3] < 128) continue; // transparent
      const bin = colourBin(pixels[i], pixels[i + 1], pixels[i + 2]);
      histogram[bin] += 1;
      const cell = Math.min(GRID - 1, Math.floor((y * GRID) / height)) * GRID + Math.min(GRID - 1, Math.floor((x * GRID) / width));
      cells[cell][bin] += 1;
      counted += 1;
    }
  }
  return {
    histogram: histogram.map((count) => count / Math.max(1, counted)),
    grid: cells.map((counts) => counts.indexOf(Math.max(...counts))),
  };
}

/** A compact text form: 9 shares as base-36 digits (0-35), then 9 grid colours. */
export function encodeSignature(signature: ColourSignature): string {
  return signature.histogram.map((share) => Math.round(share * 35).toString(36)).join('') + signature.grid.join('');
}

export function decodeSignature(text: string): ColourSignature {
  const histogram = Array.from(text.slice(0, BINS), (digit) => parseInt(digit, 36) / 35);
  const total = histogram.reduce((a, b) => a + b, 0) || 1;
  return { histogram: histogram.map((share) => share / total), grid: Array.from(text.slice(BINS), Number) };
}

/** Mirrors the grid left to right (a flag seen from behind). */
function mirrored(grid: number[]): number[] {
  const result: number[] = [];
  for (let row = 0; row < GRID; row++) result.push(...grid.slice(row * GRID, row * GRID + GRID).reverse());
  return result;
}

/** 0 (nothing alike) to 1 (same colours in the same places). */
export function similarity(photo: ColourSignature, flag: ColourSignature): number {
  let shared = 0;
  for (let i = 0; i < BINS; i++) shared += Math.min(photo.histogram[i], flag.histogram[i]);
  const gridMatch = (grid: number[]) => grid.filter((bin, i) => bin === flag.grid[i]).length / grid.length;
  return 0.6 * shared + 0.4 * Math.max(gridMatch(photo.grid), gridMatch(mirrored(photo.grid)));
}
