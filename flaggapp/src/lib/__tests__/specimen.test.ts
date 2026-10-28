import { catalog } from '@/data/catalog';
import { directoryFlag, flagDirectory, flagSignatures } from '@/data/locker';

import { nicheFeed, nichePacks, NICHES, nicheSummary } from '../niches';
import { flagRatio, lookalikes, placeOf, tincturesOf } from '../specimen';
import { viewfinderCrop } from '../viewfinder';

describe('specimens', () => {
  test('proportions read height to width', () => {
    expect(flagRatio(480, 320)).toBe('2:3');
    expect(flagRatio(480, 288)).toBe('3:5');
    expect(flagRatio(480, 295)).toBe('8:13');
    expect(flagRatio(480, 480)).toBe('1:1');
    expect(flagRatio(480, 189)).toBe('11:28');
  });

  test('tinctures are heraldic and most prominent first', () => {
    expect(tincturesOf(flagSignatures('Countries/Japan')!).map((t) => t.name)).toEqual(['Argent', 'Gules']);
    expect(tincturesOf(flagSignatures('Countries/Germany')!).map((t) => t.name).sort()).toEqual(['Gules', 'Or', 'Sable']);
  });

  test('lookalikes share colours and layout', () => {
    const names = lookalikes(directoryFlag('Countries/Chad')!, flagDirectory, flagSignatures, 4).map((f) => f.n);
    expect(names).toContain('Romania');
  });

  test('places from pack titles', () => {
    expect(placeOf('Germany — States')).toEqual({ country: 'Germany', kind: 'State flag', tag: 'STATE' });
    expect(placeOf('Countries of the World')).toEqual({ country: null, kind: 'Country flag', tag: 'COUNTRY' });
    expect(placeOf('Slovenia — Municipalities').tag).toBe('TOWN');
    expect(placeOf('Malta — Local Councils').tag).toBe('TOWN');
    expect(placeOf('Albania — Counties').tag).toBe('COUNTY');
    expect(placeOf('United Kingdom — Countries').tag).toBe('NATION');
    expect(placeOf('South Korea — Provinces & Cities').tag).toBe('PROVINCE');
  });
});

describe('niches', () => {
  const byNiche = nichePacks(catalog);

  test('every available pack is in at least one niche', () => {
    const covered = new Set(Object.values(byNiche).flat());
    for (const section of catalog.sections) {
      for (const entry of section.packs) if (entry.available) expect(covered.has(entry.id)).toBe(true);
    }
    for (const niche of NICHES) {
      if (niche.comingSoon) expect(byNiche[niche.id]).toEqual([]);
      else expect(byNiche[niche.id].length).toBeGreaterThan(0);
    }
    expect(byNiche.lost).toEqual(['former-countries']);
    expect(byNiche.islands).toContain('mt-local-councils');
  });

  test('the feed is the same all day and only from your niches', () => {
    const feed = nicheFeed(['towns'], byNiche, flagDirectory, 20_000);
    expect(feed).toHaveLength(8);
    expect(nicheFeed(['towns'], byNiche, flagDirectory, 20_000)).toEqual(feed);
    const towns = new Set(byNiche.towns.flatMap((id) => flagDirectory.packs[id]));
    for (const flag of feed) expect(towns.has(flag.a)).toBe(true);
    expect(nicheFeed([], byNiche, flagDirectory, 20_000)).toEqual([]);
  });

  test('summary', () => {
    expect(nicheSummary(['islands', 'towns'])).toBe('Cities, islands');
    expect(nicheSummary([])).toBe('None yet');
  });
});

describe('viewfinder', () => {
  test('a centred frame on a taller photo', () => {
    // A 390 × 844 screen showing a 3024 × 4032 photo: scaled by 844 / 4032, cut at the sides.
    const crop = viewfinderCrop({ width: 390, height: 844 }, { x: 39, y: 305, width: 312, height: 208 }, { width: 3024, height: 4032 });
    const scale = 844 / 4032;
    expect(crop.width).toBe(Math.round(312 / scale));
    expect(crop.height).toBe(Math.round(208 / scale));
    expect(crop.originX + crop.width / 2).toBeCloseTo(1512, -1);
    expect(crop.originY + crop.height / 2).toBeCloseTo((305 + 104) / scale, -1);
  });

  test('stays inside the photo', () => {
    const crop = viewfinderCrop({ width: 100, height: 100 }, { x: -10, y: -10, width: 200, height: 200 }, { width: 50, height: 50 });
    expect(crop).toEqual({ originX: 0, originY: 0, width: 50, height: 50 });
  });
});
