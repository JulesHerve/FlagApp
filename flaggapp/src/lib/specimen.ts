import { msg, t } from '@/i18n';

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
  white: { get name() { return t('Argent'); }, swatch: '#FFFFFF' },
  black: { get name() { return t('Sable'); }, swatch: '#121316' },
  red: { get name() { return t('Gules'); }, swatch: '#C8102E' },
  orange: { get name() { return t('Tenné'); }, swatch: '#E87722' },
  yellow: { get name() { return t('Or'); }, swatch: '#F6C200' },
  green: { get name() { return t('Vert'); }, swatch: '#00843D' },
  'light blue': { get name() { return t('Bleu celeste'); }, swatch: '#6CACE4' },
  blue: { get name() { return t('Azure'); }, swatch: '#0A3A8C' },
  purple: { get name() { return t('Purpure'); }, swatch: '#6A2C91' },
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
  /** The tag in English, for code: "Town", "Island" … */
  type: string;
}

const KINDS: [RegExp, string, string][] = [
  [/countr(y|ies) of the world|partially recognised/i, msg('Country flag'), msg('Country|kind of place')],
  [/former countries/i, msg('Historical flag'), msg('Lost|kind of place')],
  [/territor(y|ies) & special/i, msg('Territory flag'), msg('Territory|kind of place')],
  [/municipalit|local council|castelli|boroughs|city flags/i, msg('Municipal flag'), msg('Town|kind of place')],
  [/islands/i, msg('Island flag'), msg('Island|kind of place')],
  [/count(y|ies)|district|parish/i, msg('County flag'), msg('County|kind of place')],
  [/canton/i, msg('Canton flag'), msg('Canton|kind of place')],
  [/province/i, msg('Provincial flag'), msg('Province|kind of place')],
  [/prefecture/i, msg('Prefecture flag'), msg('Prefecture|kind of place')],
  [/department/i, msg('Department flag'), msg('Dept|kind of place')],
  [/governorate/i, msg('Governorate flag'), msg('Governorate|kind of place')],
  [/emirate/i, msg('Emirate flag'), msg('Emirate|kind of place')],
  [/kingdom/i, msg('Kingdom flag'), msg('Kingdom|kind of place')],
  [/oblast|voivodeship|federal subject|autonomous communit|region/i, msg('Regional flag'), msg('Region|kind of place')],
  [/state/i, msg('State flag'), msg('State|kind of place')],
  [/countries/i, msg('National flag'), msg('Nation|kind of place')],
];

/** `english` is the pack's title in English, which says what kind of place it is. */
export function placeOf(packTitle: string, english = packTitle): Place {
  const [first, rest] = packTitle.split(' — ');
  const country = rest ? first : null;
  const subject = english.split(' — ')[1] ?? english;
  const match = KINDS.find(([pattern]) => pattern.test(subject));
  return { country, kind: t(match?.[1] ?? msg('Flag')), tag: t(match?.[2] ?? 'Flag').toUpperCase(), type: match?.[2].split('|')[0] ?? 'Flag' };
}
