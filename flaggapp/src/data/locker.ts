import { lockerSummary, signatureLookup, type Catch, type FlagDirectory } from '@/lib/locker';
import { NicheLevel } from '@/lib/niche';

/** Every collectable flag, with nicheness and the packs it completes. */
export const flagDirectory: FlagDirectory = require('../../assets/packs/flag-directory.json');

/** Colour signatures of every flag, for suggesting what's in a photo. */
export const flagSignatures = signatureLookup(require('../../assets/packs/flag-colours.json') as Record<string, string>);

const byAsset = new Map(flagDirectory.flags.map((flag) => [flag.a, flag]));

export const directoryFlag = (asset: string) => byAsset.get(asset);

/** What the locker contributes to achievements. */
export function lockerStats(catches: Record<string, Catch>) {
  const summary = lockerSummary(Object.values(catches), flagDirectory);
  return {
    flagsCaught: summary.caught.size,
    singularCaught: summary.byLevel[NicheLevel.UltraNiche].caught,
    packsCaught: summary.completedPacks,
  };
}

const flagShapes: Record<string, [number, number]> = require('../../assets/packs/flag-shapes.json');

/** A bundled flag's [width, height], in its own proportions. */
export const flagShape = (asset: string): [number, number] | undefined => flagShapes[asset];
