import { catalog, catalogEntry } from '@/data/catalog';

import { atlasPacks, learnedByPack, packsByLearned } from '../atlas';
import type { ReviewRecord } from '../records';
import { initialReviewState } from '../srs';

describe('atlas', () => {
  const tiers = atlasPacks(catalog);

  test('packs fall into countries, regions and cities', () => {
    expect(tiers.countries.map((e) => e.id)).toContain('world-countries');
    expect(tiers.regions.map((e) => e.id)).toEqual(expect.arrayContaining(['us-states', 'de-states', 'jp-prefectures']));
    expect(tiers.cities.map((e) => e.id)).toEqual(expect.arrayContaining(['si-municipalities', 'mt-local-councils']));
    const all = [...tiers.countries, ...tiers.regions, ...tiers.cities].map((e) => e.id);
    expect(all).not.toContain('former-countries');
    expect(new Set(all).size).toBe(all.length);
    for (const entry of [...tiers.countries, ...tiers.regions, ...tiers.cities]) expect(entry.available).toBe(true);
  });

  test('learned counts only familiar or better, and sort packs', () => {
    const record = (packID: string, regionID: string, interval: number): ReviewRecord => ({
      ...initialReviewState(0), packID, regionID, correct: 3, incorrect: 0, intervalDays: interval, repetitions: 3, lastReviewed: 0,
    });
    const learned = learnedByPack([record('us-states', 'US-OH', 10), record('us-states', 'US-TX', 10), record('de-states', 'DE-BY', 0)]);
    expect(learned['us-states']).toBe(2);
    expect(learned['de-states']).toBeUndefined();
    const sorted = packsByLearned([catalogEntry('de-states')!, catalogEntry('us-states')!], learned);
    expect(sorted[0].id).toBe('us-states');
  });
});

test('with nothing learned, the best-known packs come first', () => {
  const regions = packsByLearned(atlasPacks(catalog).regions, {});
  expect(regions.slice(0, 2).map((e) => e.id)).toEqual(expect.arrayContaining(['us-states']));
});
