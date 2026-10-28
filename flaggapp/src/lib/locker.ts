import { fold } from './answerMatcher';
import { decodeSignature, similarity, type ColourSignature } from './flagColours';
import { levelForScore, NICHE_LEVELS, NicheLevel } from './niche';

/**
 * The Flag Locker: flags you've photographed in the real world, collected like trading
 * cards. A flag's nicheness level is its rarity, and its nicheness rank is its number in
 * the Flagdex.
 */

/** One collectable flag (from flag-directory.json, written by tools/build_packs.py). */
export interface DirectoryFlag {
  /** Bundled image, "<Folder>/<PlaceName>". Flags are collected by image. */
  a: string;
  /** Name. */
  n: string;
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
}

/** A flag photographed in the wild. */
export interface Catch {
  id: string;
  asset: string;
  packID: string;
  regionID: string;
  /** ms since 1970 */
  caughtAt: number;
  /** The photo: a path inside the app's documents ("locker/<id>.jpg"), a data URI on the web,
   *  or null for a catch synced from another device (photos stay on the phone that took them). */
  photo: string | null;
  /** "City, Country", if the player allowed location. Kept on this device only. */
  place: string | null;
}

export const RARITY: Record<NicheLevel, string> = {
  [NicheLevel.Mainstream]: 'Common',
  [NicheLevel.OffTheBeatenTrack]: 'Uncommon',
  [NicheLevel.Niche]: 'Rare',
  [NicheLevel.VeryNiche]: 'Epic',
  [NicheLevel.UltraNiche]: 'Legendary',
};

export const rarityOf = (flag: Pick<DirectoryFlag, 's'>) => levelForScore(flag.s);

/** "#0042" */
export const dexNumber = (flag: Pick<DirectoryFlag, 'k'>) => (flag.k > 0 ? `#${String(flag.k).padStart(4, '0')}` : '#----');

export interface Match {
  flag: DirectoryFlag;
  score: number;
}

/**
 * Flags whose colours best match a photo, best first. Ties lean slightly towards better-known
 * flags, which are the ones you're more likely to come across.
 */
export function rankMatches(
  photo: ColourSignature,
  directory: FlagDirectory,
  signatures: (asset: string) => ColourSignature | null,
  limit = 12,
): Match[] {
  const matches: Match[] = [];
  for (const flag of directory.flags) {
    const signature = signatures(flag.a);
    if (!signature) continue;
    matches.push({ flag, score: similarity(photo, signature) + 0.03 * (1 - flag.s / 100) });
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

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

/** Flags whose name contains the query, ignoring case and accents; better-known first. */
export function searchDirectory(directory: FlagDirectory, query: string, limit = 30): DirectoryFlag[] {
  const needle = fold(query.trim());
  if (!needle) return [];
  return directory.flags.filter((flag) => fold(flag.n).includes(needle)).slice(0, limit);
}

export interface LockerSummary {
  /** Images caught at least once. */
  caught: Set<string>;
  total: number;
  /** Caught and total flags at each rarity. */
  byRarity: Record<NicheLevel, { caught: number; total: number }>;
  /** Pack ID → caught and total flags. */
  packs: Record<string, { caught: number; total: number }>;
  completedPacks: number;
}

export function lockerSummary(catches: readonly Catch[], directory: FlagDirectory): LockerSummary {
  const caught = new Set(catches.map((c) => c.asset));
  const byRarity = Object.fromEntries(NICHE_LEVELS.map((level) => [level, { caught: 0, total: 0 }])) as LockerSummary['byRarity'];
  for (const flag of directory.flags) {
    const rarity = byRarity[rarityOf(flag)];
    rarity.total += 1;
    if (caught.has(flag.a)) rarity.caught += 1;
  }
  const packs: LockerSummary['packs'] = {};
  let completedPacks = 0;
  for (const [packID, assets] of Object.entries(directory.packs)) {
    const count = assets.filter((asset) => caught.has(asset)).length;
    packs[packID] = { caught: count, total: assets.length };
    if (count > 0 && count === assets.length) completedPacks += 1;
  }
  return { caught, total: directory.flags.length, byRarity, packs, completedPacks };
}
