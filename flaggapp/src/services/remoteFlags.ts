import AsyncStorage from '@react-native-async-storage/async-storage';

import type { FlagSource } from '@/data/types';

/**
 * A few flags aren't bundled; they come from Wikimedia Commons, looked up through the
 * region's Wikidata item. File names are remembered, and expo-image keeps the pictures on
 * disk, so they work offline after the first view.
 */
const CACHE_KEY = 'wikidata-flag-files';
const THUMBNAIL_WIDTH = 480;

let fileNames: Record<string, string> | null = null;
const inFlight = new Map<string, Promise<string | null>>();

async function cachedFileNames(): Promise<Record<string, string>> {
  if (!fileNames) {
    try {
      fileNames = JSON.parse((await AsyncStorage.getItem(CACHE_KEY)) ?? '{}');
    } catch {
      fileNames = {};
    }
  }
  return fileNames!;
}

export function commonsURL(fileName: string): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName.replace(/ /g, '_'))}?width=${THUMBNAIL_WIDTH}`;
}

/**
 * Picks the preferred-rank flag, else a normal-rank one without an end date (P582), so
 * historical flags aren't shown for current regions.
 */
export function currentFlagFileName(claimsJSON: unknown): string | null {
  type Claim = { rank?: string; mainsnak?: { datavalue?: { value?: unknown } }; qualifiers?: Record<string, unknown> };
  const claims = (claimsJSON as { claims?: { P41?: Claim[] } })?.claims?.P41;
  if (!Array.isArray(claims)) return null;
  const active = claims.filter((claim) => claim.rank !== 'deprecated');
  const chosen = active.find((claim) => claim.rank === 'preferred')
    ?? active.find((claim) => !claim.qualifiers?.P582)
    ?? active[0];
  const value = chosen?.mainsnak?.datavalue?.value;
  return typeof value === 'string' ? value : null;
}

async function wikidataFileName(qid: string): Promise<string | null> {
  const cache = await cachedFileNames();
  if (cache[qid]) return cache[qid];
  const url = `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${encodeURIComponent(qid)}&property=P41&format=json&origin=*`;
  const response = await fetch(url, { headers: { 'Api-User-Agent': 'NicheStandard/1.0 (flag-learning app; https://github.com/julesherve/flagapp)' } });
  if (!response.ok) return null;
  const fileName = currentFlagFileName(await response.json());
  if (fileName) {
    cache[qid] = fileName;
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cache)).catch(() => {});
  }
  return fileName;
}

/** The image URL of a flag that isn't bundled, or null if there isn't one. */
export function remoteFlagURL(source: FlagSource): Promise<string | null> {
  if (source.commons) return Promise.resolve(commonsURL(source.commons));
  const qid = source.wikidata;
  if (!qid) return Promise.resolve(null);
  let task = inFlight.get(qid);
  if (!task) {
    task = wikidataFileName(qid)
      .then((fileName) => (fileName ? commonsURL(fileName) : null))
      .catch(() => null)
      .finally(() => inFlight.delete(qid));
    inFlight.set(qid, task);
  }
  return task;
}
