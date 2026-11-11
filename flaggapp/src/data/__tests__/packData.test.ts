import { NicheLevel } from '@/lib/niche';

import { catalog, catalogEntries, catalogEntry, entryLevel, hasFlag, isQuizzable, loadPack, nicheIndex, packLevel, showsMap } from '../catalog';
import { flagImages } from '../generated/flags';
import { packLoaders } from '../generated/packs';

/** Sanity checks over the bundled pack data produced by tools/build_packs.py. */
const available = catalogEntries.filter((entry) => entry.available);

test('the catalog has available packs, each with a loader', () => {
  expect(available.length).toBeGreaterThan(50);
  for (const entry of available) expect(packLoaders[entry.id]).toBeDefined();
});

test('every available pack loads with valid regions', () => {
  for (const entry of available) {
    const pack = loadPack(entry.id)!;
    expect(pack).not.toBeNull();
    expect(pack.regions).toHaveLength(entry.regionCount!);
    expect(new Set(pack.regions.map((r) => r.id)).size).toBe(pack.regions.length);
    for (const region of pack.regions) {
      // A region with no flag of its own explains why in its note.
      expect(hasFlag(region.flag) || Boolean(region.note)).toBe(true);
      if (showsMap(pack)) {
        // Regions without a shape are drawn as a marker at their label point.
        expect(region.label).toBeTruthy();
      }
      if (region.flag.asset) expect(flagImages[region.flag.asset]).toBeDefined();
    }
  }
});

test('every available pack has a level, and its quizzable flags are ranked', () => {
  expect(catalog.rankedFlags ?? 0).toBeGreaterThan(2000);
  expect(nicheIndex.total).toBeGreaterThan(2000);
  for (const entry of available) {
    expect(entry.level).toBeDefined();
    const pack = loadPack(entry.id)!;
    expect(packLevel(pack)).toBe(entryLevel(entry));
    for (const region of pack.regions.filter(isQuizzable)) expect(region.nicheRank).toBeDefined();
  }
});

test('nicheness puts famous flags first', () => {
  const world = loadPack('world-countries')!;
  const slovenia = loadPack('si-municipalities')!;
  const rank = (id: string) => world.regions.find((r) => r.id === id)!.nicheRank!;
  expect(rank('US')).toBeLessThan(rank('VA'));
  const mostNicheCountry = Math.max(...world.regions.map((r) => r.nicheRank ?? 0));
  expect(slovenia.regions.every((r) => (r.nicheRank ?? Infinity) > mostNicheCountry)).toBe(true);
  expect(entryLevel(catalogEntry('world-countries')!)).toBe(NicheLevel.Mainstream);
  expect(entryLevel(catalogEntry('si-municipalities')!)).toBe(NicheLevel.UltraNiche);
});

test('regions that share their parent country’s flag are not quizzed', () => {
  // Saint-Martin flies the French tricolour until its local flag is bundled.
  const saintMartin = loadPack('territories')!.regions.find((r) => r.id === 'MF')!;
  if (/Officially uses the French tricolour/.test(saintMartin.note ?? '')) expect(isQuizzable(saintMartin)).toBe(false);
});

test('packs without a map still have a flag for every region', () => {
  for (const entry of catalogEntries.filter((e) => e.available && e.hasMap === false)) {
    for (const region of loadPack(entry.id)!.regions) expect(hasFlag(region.flag)).toBe(true);
  }
});

test('places with a widely flown local flag use it', () => {
  const reunion = loadPack('fr-regions')!.regions.find((r) => r.id === 'FR-974')!;
  expect(reunion.flag.asset).toBe('FrenchRegions/Reunion');
  expect(isQuizzable(reunion)).toBe(true);
  const barth = loadPack('territories')!.regions.find((r) => r.id === 'BL')!;
  expect(barth.flag.asset).toBe('Territories/SaintBarthelemy');
  expect(isQuizzable(barth)).toBe(true);
});
