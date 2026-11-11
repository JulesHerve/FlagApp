import { findRegion } from '@/data/catalog';
import { regionKey } from '@/data/regions';
import { shelfSummary, signatureLookup, type DirectoryFlag, type FlagDirectory } from '@/lib/directory';
import { decodeTone, INK, type FlagTone } from '@/lib/flagTone';
import { NicheLevel } from '@/lib/niche';
import type { FavouriteRecord } from '@/lib/records';

/** Every collectable flag, with nicheness and the packs it completes. */
export const flagDirectory: FlagDirectory = require('../../assets/packs/flag-directory.json');

/** Colour signatures of every flag, for naming its tinctures and finding lookalikes. */
export const flagSignatures = signatureLookup(require('../../assets/packs/flag-colours.json') as Record<string, string>);

const byAsset = new Map(flagDirectory.flags.map((flag) => [flag.a, flag]));
const byRegion = new Map(flagDirectory.flags.map((flag) => [regionKey(flag.p, flag.r), flag]));

export const directoryFlag = (asset: string) => byAsset.get(asset);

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

/** A region outside its flag's main pack (e.g. a country in Former Countries): look up its image. */
function sharedFlag(record: FavouriteRecord): DirectoryFlag | undefined {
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
