import { COLOUR_NAMES, similarity, type ColourSignature } from './flagColours';
import type { DirectoryFlag, FlagDirectory } from './directory';

/**
 * What a flag's page says about it as a specimen: its tinctures (colours, in heraldic
 * terms), its proportions, the flags it's easily confused with, and what kind of place it
 * belongs to.
 */

export interface Tincture {
  name: string;
  swatch: string;
}

/** COLOUR_NAMES in heraldry. */
const TINCTURES: Record<(typeof COLOUR_NAMES)[number], Tincture> = {
  white: { name: 'Argent', swatch: '#FFFFFF' },
  black: { name: 'Sable', swatch: '#121316' },
  red: { name: 'Gules', swatch: '#C8102E' },
  orange: { name: 'Tenné', swatch: '#E87722' },
  yellow: { name: 'Or', swatch: '#F6C200' },
  green: { name: 'Vert', swatch: '#00843D' },
  'light blue': { name: 'Bleu celeste', swatch: '#6CACE4' },
  blue: { name: 'Azure', swatch: '#0A3A8C' },
  purple: { name: 'Purpure', swatch: '#6A2C91' },
};

/** The flag's main colours, most prominent first. */
export function tincturesOf(signature: ColourSignature, minimumShare = 0.05): Tincture[] {
  return signature.histogram
    .map((share, bin) => ({ share, bin }))
    .filter(({ share }) => share >= minimumShare)
    .sort((a, b) => b.share - a.share)
    .map(({ bin }) => TINCTURES[COLOUR_NAMES[bin]]);
}

/**
 * Proportions as vexillologists write them, height to width: "2:3", "8:13", "1:1". Falls
 * back to one decimal place ("1:2.5") for shapes with no neat ratio.
 */
export function flagRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) return '–';
  const aspect = height / width;
  for (let w = 1; w <= 30; w++) {
    const h = Math.round(aspect * w);
    if (h > 0 && Math.abs(h / w - aspect) / aspect < 0.005) return `${h}:${w}`;
  }
  return height <= width ? `1:${(width / height).toFixed(1)}` : `${(height / width).toFixed(1)}:1`;
}

/** Flags whose colours and layout are closest to this one's: the ones to tell it apart from. */
export function lookalikes(
  flag: DirectoryFlag,
  directory: FlagDirectory,
  signatures: (asset: string) => ColourSignature | null,
  limit = 4,
): DirectoryFlag[] {
  const own = signatures(flag.a);
  if (!own) return [];
  const scored: { flag: DirectoryFlag; score: number }[] = [];
  for (const other of directory.flags) {
    if (other.a === flag.a) continue;
    const signature = signatures(other.a);
    if (signature) scored.push({ flag: other, score: similarity(own, signature) });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((entry) => entry.flag);
}

/** Pack titles look like "Germany — States" or "Countries of the World". */
export interface Place {
  /** "Germany", or null for packs that span the world. */
  country: string | null;
  /** "State flag", "Country flag", "Municipal flag" … */
  kind: string;
  /** Short, for tags: "STATE", "CITY", "ISLAND" … */
  tag: string;
}

const KINDS: [RegExp, string, string][] = [
  [/countr(y|ies) of the world|partially recognised/i, 'Country flag', 'Country'],
  [/former countries/i, 'Historical flag', 'Lost'],
  [/territor(y|ies) & special/i, 'Territory flag', 'Territory'],
  [/municipalit|local council|castelli|boroughs|city flags/i, 'Municipal flag', 'Town'],
  [/islands/i, 'Island flag', 'Island'],
  [/count(y|ies)|district|parish/i, 'County flag', 'County'],
  [/canton/i, 'Canton flag', 'Canton'],
  [/province/i, 'Provincial flag', 'Province'],
  [/prefecture/i, 'Prefecture flag', 'Prefecture'],
  [/department/i, 'Department flag', 'Dept'],
  [/governorate/i, 'Governorate flag', 'Governorate'],
  [/emirate/i, 'Emirate flag', 'Emirate'],
  [/kingdom/i, 'Kingdom flag', 'Kingdom'],
  [/oblast|voivodeship|federal subject|autonomous communit|region/i, 'Regional flag', 'Region'],
  [/state/i, 'State flag', 'State'],
  [/countries/i, 'National flag', 'Nation'],
];

export function placeOf(packTitle: string): Place {
  const [first, rest] = packTitle.split(' — ');
  const country = rest ? first : null;
  const subject = rest ?? first;
  const match = KINDS.find(([pattern]) => pattern.test(subject));
  return { country, kind: match?.[1] ?? 'Flag', tag: (match?.[2] ?? 'Flag').toUpperCase() };
}
