import { catalog } from '@/data/catalog';
import { directoryFlag, flagDirectory, flagSignatures } from '@/data/directory';

import { nicheFeed, nichePacks, NICHES, nicheSummary } from '../niches';
import { flagRatio, lookalikes, placeOf, tincturesOf } from '../specimen';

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
    expect(placeOf('Germany — States')).toEqual({ country: 'Germany', kind: 'State flag', tag: 'STATE', type: 'State' });
    expect(placeOf('Countries of the World')).toEqual({ country: null, kind: 'Country flag', tag: 'COUNTRY', type: 'Country' });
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
      else expect(byNiche[niche.id]).toBeDefined();
    }
    expect(byNiche.lost).toContain('former-countries');
    expect(byNiche.royals).toContain('royal-standards');
    expect(byNiche.islands).toContain('territories');
    // Island countries' divisions are with other countries' states, not islands.
    for (const pack of ['mt-local-councils', 'km-islands', 'tt-regions-boroughs', 'cv-municipalities']) {
      expect(byNiche.islands).not.toContain(pack);
      expect(byNiche.states).toContain(pack);
    }
    expect(byNiche.antarctic).toEqual(['antarctic']);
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
