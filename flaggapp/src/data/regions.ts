import type { FlagSource, PackData, RegionData } from './types';

export type Pack = PackData;
export type Region = RegionData;

/** "packID/regionID", the key progress and favourites are stored under. */
export const regionKey = (packID: string, regionID: string) => `${packID}/${regionID}`;

export function parseRegionKey(key: string): { packID: string; regionID: string } | null {
  const slash = key.indexOf('/');
  return slash > 0 ? { packID: key.slice(0, slash), regionID: key.slice(slash + 1) } : null;
}

export const hasFlag = (flag: FlagSource) => Boolean(flag.asset || flag.commons || flag.wikidata);

/** Whether quizzes can ask about this region's flag. */
export const isQuizzable = (region: Region) => hasFlag(region.flag) && !region.excludeFromQuiz;

/** False for packs without boundaries (e.g. historical flags): no map, no map mode. */
export const showsMap = (pack: Pack) => pack.hasMap !== false;

export const allNames = (region: Region) => [region.name, ...(region.aliases ?? []), ...(region.answers ?? [])];

export const showsMarker = (region: Region) => Boolean(region.marker) || region.polygons.length === 0;
