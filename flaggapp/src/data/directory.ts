import { findRegion } from '@/data/catalog';
import { regionKey } from '@/data/regions';
import { onLanguageChange } from '@/i18n';
import { shelfSummary, signatureLookup, type DirectoryFlag, type FlagDirectory } from '@/lib/directory';
import { decodeTone, INK, type FlagTone } from '@/lib/flagTone';
import { NicheLevel } from '@/lib/niche';
import type { FavouriteRecord, ReviewRecord } from '@/lib/records';
import { Mastery, masteryOf } from '@/lib/srs';

import { translateDirectory } from './translate';

/** Every collectable flag, with nicheness and the packs it completes. */
export const flagDirectory: FlagDirectory = require('../../assets/packs/flag-directory.json');
translateDirectory(flagDirectory.flags);
onLanguageChange(() => translateDirectory(flagDirectory.flags));

/** Colour signatures of every flag, for naming its tinctures and finding lookalikes. */
export const flagSignatures = signatureLookup(require('../../assets/packs/flag-colours.json') as Record<string, string>);

const byAsset = new Map(flagDirectory.flags.map((flag) => [flag.a, flag]));
const byRegion = new Map(flagDirectory.flags.map((flag) => [regionKey(flag.p, flag.r), flag]));

export const directoryFlag = (asset: string) => byAsset.get(asset);

/** Image → the packs it's in, in catalog order. */
const packsByAsset = new Map<string, string[]>();
for (const [packID, assets] of Object.entries(flagDirectory.packs)) {
  for (const asset of assets) packsByAsset.set(asset, [...(packsByAsset.get(asset) ?? []), packID]);
}

/** The packs a flag is in. */
export const packsWithFlag = (asset: string | undefined): string[] => (asset ? packsByAsset.get(asset) ?? [] : []);

/** "packID/regionID" → every place with the same flag (itself included), for shared progress. */
const homesByRegion = new Map<string, string[]>();
for (const places of Object.values(flagDirectory.homes ?? {})) {
  const keys = places.map(([packID, regionID]) => regionKey(packID, regionID));
  for (const key of keys) homesByRegion.set(key, keys);
}

/** The other places with this same flag, in other packs: knowing it in one counts in all. */
export function sameFlagElsewhere(packID: string, regionID: string): { packID: string; regionID: string }[] {
  const key = regionKey(packID, regionID);
  return (homesByRegion.get(key) ?? [])
    .filter((other) => other !== key)
    .map((other) => {
      const slash = other.indexOf('/');
      return { packID: other.slice(0, slash), regionID: other.slice(slash + 1) };
    });
}

/** One key per flag, whichever pack it's in: for counting flags rather than places. */
export const flagIdentity = (packID: string, regionID: string): string => {
  const key = regionKey(packID, regionID);
  return homesByRegion.get(key)?.[0] ?? key;
};

const flagShapes: Record<string, [number, number]> = require('../../assets/packs/flag-shapes.json');

/** A bundled flag's [width, height], in its own proportions. */
export const flagShape = (asset: string): [number, number] | undefined => flagShapes[asset];

const flagTones: Record<string, string> = require('../../assets/packs/flag-tones.json');

/** A flag's colour field: its main colour and the text colour that reads on it. */
export const flagTone = (asset: string | undefined): FlagTone =>
  (asset && flagTones[asset] ? decodeTone(flagTones[asset]) : { background: INK, text: 'white' });

/**
 * The flags on the shelf (stored as favourites, keyed "packID/regionID"), newest first. A
 * region whose flag is shared with another pack counts once, under the shared image.
 */
export function shelfFlags(shelf: Record<string, FavouriteRecord>): { flag: DirectoryFlag; record: FavouriteRecord }[] {
  const seen = new Set<string>();
  const result: { flag: DirectoryFlag; record: FavouriteRecord }[] = [];
  for (const record of Object.values(shelf).sort((a, b) => b.createdAt - a.createdAt)) {
    const flag = byRegion.get(regionKey(record.packID, record.regionID)) ?? sharedFlag(record);
    if (!flag || seen.has(flag.a)) continue;
    seen.add(flag.a);
    result.push({ flag, record });
  }
  return result;
}

/** The flags you know (familiar or mastered), rarest first: one each, whichever pack. */
export function knownFlags(reviews: Record<string, ReviewRecord>): DirectoryFlag[] {
  const seen = new Set<string>();
  const result: DirectoryFlag[] = [];
  for (const record of Object.values(reviews)) {
    if (masteryOf(record) < Mastery.Familiar) continue;
    const flag = byRegion.get(regionKey(record.packID, record.regionID)) ?? sharedFlag(record);
    if (!flag || seen.has(flag.a)) continue;
    seen.add(flag.a);
    result.push(flag);
  }
  return result.sort((a, b) => b.s - a.s);
}

/** A region outside its flag's main pack (e.g. a country in Former Countries): look up its image. */
function sharedFlag(record: { packID: string; regionID: string }): DirectoryFlag | undefined {
  const asset = findRegion(record.packID, record.regionID)?.flag.asset;
  return asset ? byAsset.get(asset) : undefined;
}

/** What the shelf contributes to achievements. */
export function shelfStats(shelf: Record<string, FavouriteRecord>) {
  const flags = shelfFlags(shelf);
  const summary = shelfSummary(new Set(flags.map(({ flag }) => flag.a)), flagDirectory);
  return {
    shelfCount: flags.length,
    singularOnShelf: summary.byLevel[NicheLevel.UltraNiche].caught,
    packsOnShelf: summary.completedPacks,
  };
}
