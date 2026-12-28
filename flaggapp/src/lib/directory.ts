import { t } from '@/i18n';

import { fold } from './answerMatcher';
import { decodeSignature, type ColourSignature } from './flagColours';
import { levelFloor, levelForScore, NICHE_LEVELS, NicheLevel } from './niche';

/**
 * Every collectable flag, one per distinct image, for the Shelf, search, and the Learn and
 * Atlas tabs. A flag's depth level (Known … Singular) is how rare a find it is, and its
 * nicheness rank is its catalogue number.
 */

/** One collectable flag (from flag-directory.json, written by tools/build_packs.py). */
export interface DirectoryFlag {
  /** Bundled image, "<Folder>/<PlaceName>". Flags are collected by image. */
  a: string;
  /** Name. */
  n: string;
  /** Name in English, in any language: what picks a duel's or a day's flags, so they're the same for everyone. */
  e?: string;
  /** The most mainstream pack and region using this image. */
  p: string;
  r: string;
  /** Nicheness score, 0-100. */
  s: number;
  /** Nicheness rank, the Flagdex number (0 if unranked). */
  k: number;
}

export interface FlagDirectory {
  flags: DirectoryFlag[];
  /** Pack ID → the images in it, for completing a pack. */
  packs: Record<string, string[]>;
  /**
   * The same flag in several packs (the Holy Roman Empire in Empires and Extinct States):
   * image → its [packID, regionID] places. Progress and favourites are shared between them.
   */
  homes?: Record<string, [string, string][]>;
}

export const levelOf = (flag: Pick<DirectoryFlag, 's'>) => levelForScore(flag.s);

/** A flag's catalogue number, its nicheness rank: "No. 0042". */
export const dexNumber = (flag: Pick<DirectoryFlag, 'k'>) => t('No. {number}', { number: flag.k > 0 ? String(flag.k).padStart(4, '0') : '----' });

/** Decodes and caches signatures from flag-colours.json. */
export function signatureLookup(encoded: Record<string, string>): (asset: string) => ColourSignature | null {
  const cache = new Map<string, ColourSignature>();
  return (asset) => {
    const cached = cache.get(asset);
    if (cached) return cached;
    const text = encoded[asset];
    if (!text) return null;
    const signature = decodeSignature(text);
    cache.set(asset, signature);
    return signature;
  };
}

/** Whether a flag's name, or its English name, contains some folded text. */
export const matchesName = (flag: DirectoryFlag, needle: string) => fold(flag.n).includes(needle) || (flag.e != null && fold(flag.e).includes(needle));

/** Flags whose name contains the query, ignoring case and accents; better-known first. */
export function searchDirectory(directory: FlagDirectory, query: string, limit = 30): DirectoryFlag[] {
  const needle = fold(query.trim());
  if (!needle) return [];
  return directory.flags.filter((flag) => matchesName(flag, needle)).slice(0, limit);
}

export interface ShelfSummary {
  /** Images on the shelf. */
  caught: ReadonlySet<string>;
  total: number;
  /** Caught and total flags at each level. */
  byLevel: Record<NicheLevel, { caught: number; total: number }>;
  /** Pack ID → caught and total flags. */
  packs: Record<string, { caught: number; total: number }>;
  completedPacks: number;
}

/** Shelf progress overall, by level and by pack, from the images on the shelf. */
export function shelfSummary(caught: ReadonlySet<string>, directory: FlagDirectory): ShelfSummary {
  const byLevel = Object.fromEntries(NICHE_LEVELS.map((level) => [level, { caught: 0, total: 0 }])) as ShelfSummary['byLevel'];
  for (const flag of directory.flags) {
    const counts = byLevel[levelOf(flag)];
    counts.total += 1;
    if (caught.has(flag.a)) counts.caught += 1;
  }
  const packs: ShelfSummary['packs'] = {};
  let completedPacks = 0;
  for (const [packID, assets] of Object.entries(directory.packs)) {
    const count = assets.filter((asset) => caught.has(asset)).length;
    packs[packID] = { caught: count, total: assets.length };
    if (count > 0 && count === assets.length) completedPacks += 1;
  }
  return { caught, total: directory.flags.length, byLevel, packs, completedPacks };
}

/** How many of your deepest flags make up your depth. */
const DEPTH_SAMPLE = 10;

/**
 * Your shelf's depth, 0-100: the average depth of your deepest flags (up to ten), so a few
 * deep finds count for more than lots of famous ones. With the next level and how far off it is.
 */
export function shelfDepth(caught: ReadonlySet<string>, directory: FlagDirectory) {
  const depths = directory.flags.filter((flag) => caught.has(flag.a)).map((flag) => flag.s).sort((a, b) => b - a).slice(0, DEPTH_SAMPLE);
  const depth = depths.length ? Math.round(depths.reduce((sum, value) => sum + value, 0) / depths.length) : 0;
  const level = levelForScore(depth);
  const next = level < NicheLevel.UltraNiche ? ((level + 1) as NicheLevel) : null;
  return { depth, level, next, toNext: next ? levelFloor(next) - depth : 0 };
}
