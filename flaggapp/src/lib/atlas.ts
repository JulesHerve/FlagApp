import type { CatalogData, CatalogEntry } from '@/data/types';
import { t } from '@/i18n';

import { type ReviewRecord } from './records';
import { placeOf } from './specimen';
import { Mastery, masteryOf } from './srs';

/**
 * The Atlas's levels of detail: countries (and territories) on the world map, then each
 * country's regions (states, provinces, counties …), then its cities and towns.
 */
export type AtlasTier = 'countries' | 'regions' | 'cities';

export const ATLAS_TIERS: { id: AtlasTier; title: string }[] = [
  { id: 'countries', get title() { return t('Countries'); } },
  { id: 'regions', get title() { return t('Regions'); } },
  { id: 'cities', get title() { return t('Cities & towns'); } },
];

/** Which tier a pack's map belongs to, or null for packs that aren't places on today's map. */
export function tierOf(entry: Pick<CatalogEntry, 'title' | 'english'>, sectionID: string): AtlasTier | null {
  if (sectionID === 'national') return 'countries';
  if (!sectionID.startsWith('subnational') && sectionID !== 'europe') return null;
  return placeOf(entry.english ?? entry.title).type === 'Town' ? 'cities' : 'regions';
}

/** Available packs in each tier, in catalog order. */
export function atlasPacks(catalog: CatalogData): Record<AtlasTier, CatalogEntry[]> {
  const result: Record<AtlasTier, CatalogEntry[]> = { countries: [], regions: [], cities: [] };
  for (const section of catalog.sections) {
    for (const entry of section.packs) {
      const tier = entry.available ? tierOf(entry, section.id) : null;
      if (tier) result[tier].push(entry);
    }
  }
  return result;
}

/** How many flags in each pack the player has learned (familiar or mastered). */
export function learnedByPack(reviews: Iterable<ReviewRecord>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const record of reviews) {
    if (masteryOf(record) >= Mastery.Familiar) counts[record.packID] = (counts[record.packID] ?? 0) + 1;
  }
  return counts;
}

/** A tier's packs: the ones you've learned most of first, then the best-known. */
export function packsByLearned(entries: readonly CatalogEntry[], learned: Record<string, number>): CatalogEntry[] {
  return entries
    .map((entry, index) => ({ entry, index, count: learned[entry.id] ?? 0 }))
    .sort((a, b) => b.count - a.count || (a.entry.niche ?? 0) - (b.entry.niche ?? 0) || a.index - b.index)
    .map(({ entry }) => entry);
}
