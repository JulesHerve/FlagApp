import { findRegion } from '@/data/catalog';
import { flagImages } from '@/data/generated/flags';
import { directoryFlag, flagDirectory, flagSignatures, shelfFlags, shelfStats } from '@/data/directory';
import type { FavouriteRecord } from '../records';

import { ACHIEVEMENTS, computeStats, newlyEarned } from '../achievements';
import { COLOUR_NAMES, colourBin, decodeSignature, encodeSignature, SAMPLE_HEIGHT, SAMPLE_WIDTH, signatureFromPixels, similarity } from '../flagColours';
import { dexNumber, levelOf, searchDirectory, shelfDepth, shelfSummary } from '../directory';
import { NicheLevel } from '../niche';
import { seededRandom } from '../random';

type RGB = [number, number, number];

/** A flag-like picture: `paint(x, y)` (0-1 coordinates) gives the colour, plus some noise. */
function photo(paint: (x: number, y: number) => RGB, seed = 1) {
  const random = seededRandom(BigInt(seed));
  const pixels = new Uint8Array(SAMPLE_WIDTH * SAMPLE_HEIGHT * 4);
  for (let y = 0; y < SAMPLE_HEIGHT; y++) {
    for (let x = 0; x < SAMPLE_WIDTH; x++) {
      const colour = paint((x + 0.5) / SAMPLE_WIDTH, (y + 0.5) / SAMPLE_HEIGHT);
      const i = (y * SAMPLE_WIDTH + x) * 4;
      // Slightly dim, slightly noisy, as photos are.
      colour.forEach((value, c) => (pixels[i + c] = Math.max(0, Math.min(255, Math.round(value * 0.9 + (random() - 0.5) * 30)))));
      pixels[i + 3] = 255;
    }
  }
  return signatureFromPixels(pixels, SAMPLE_WIDTH, SAMPLE_HEIGHT);
}

const blue: RGB = [0, 85, 164];
const white: RGB = [255, 255, 255];
const red: RGB = [220, 30, 40];
const black: RGB = [0, 0, 0];
const gold: RGB = [255, 206, 0];

const france = photo((x) => (x < 1 / 3 ? blue : x < 2 / 3 ? white : red));
const germany = photo((_, y) => (y < 1 / 3 ? black : y < 2 / 3 ? red : gold), 2);

describe('flag colours', () => {
  test('colour bins', () => {
    expect(COLOUR_NAMES[colourBin(250, 250, 250)]).toBe('white');
    expect(COLOUR_NAMES[colourBin(10, 10, 10)]).toBe('black');
    expect(COLOUR_NAMES[colourBin(220, 30, 40)]).toBe('red');
    expect(COLOUR_NAMES[colourBin(0, 85, 164)]).toBe('blue');
    expect(COLOUR_NAMES[colourBin(0, 140, 60)]).toBe('green');
    expect(COLOUR_NAMES[colourBin(255, 206, 0)]).toBe('yellow');
  });

  test('signatures survive encoding', () => {
    const decoded = decodeSignature(encodeSignature(france));
    expect(decoded.grid).toEqual(france.grid);
    decoded.histogram.forEach((share, i) => expect(share).toBeCloseTo(france.histogram[i], 1));
  });

  test('a flag is most like itself, and mirroring is forgiven', () => {
    const mirrored = photo((x) => (x < 1 / 3 ? red : x < 2 / 3 ? white : blue));
    expect(similarity(france, france)).toBeCloseTo(1, 5);
    expect(similarity(france, mirrored)).toBeGreaterThan(0.9);
    expect(similarity(france, germany)).toBeLessThan(0.5);
  });

});

describe('flag directory', () => {
  test('every collectable flag has an image, a colour signature and a page', () => {
    expect(flagDirectory.flags.length).toBeGreaterThan(2000);
    for (const flag of flagDirectory.flags) {
      expect(flagImages[flag.a]).toBeDefined();
      expect(flagSignatures(flag.a)).not.toBeNull();
      expect(findRegion(flag.p, flag.r)?.flag.asset).toBe(flag.a);
    }
  });

  test('pack pages list known flags', () => {
    for (const assets of Object.values(flagDirectory.packs)) {
      for (const asset of assets) expect(directoryFlag(asset)).toBeDefined();
    }
  });

  test('catalogue numbers and levels', () => {
    const japanFlag = directoryFlag('Countries/Japan')!;
    expect(dexNumber(japanFlag)).toBe('No. 0009');
    expect(levelOf(japanFlag)).toBe(NicheLevel.Mainstream);
    expect(levelOf({ s: 99 })).toBe(NicheLevel.UltraNiche);
  });

  test('search ignores case and accents', () => {
    expect(searchDirectory(flagDirectory, 'razkrizje').map((f) => f.n)).toContain('Razkrižje');
    expect(searchDirectory(flagDirectory, 'FRANCE')[0].n).toBe('France');
    expect(searchDirectory(flagDirectory, '  ')).toEqual([]);
  });
});

describe('shelf', () => {
  const on = (packID: string, regionID: string, createdAt = 0): [string, FavouriteRecord] => [`${packID}/${regionID}`, { packID, regionID, createdAt }];

  test('shelf flags are newest first, one per image, including flags shared between packs', () => {
    const shelf = Object.fromEntries([on('world-countries', 'FR', 1), on('world-countries', 'JP', 2), on('world-countries', 'FR', 3)]);
    expect(shelfFlags(shelf).map(({ flag }) => flag.n)).toEqual(['France', 'Japan']);
    // Byelorussian SSR's image belongs to Former Countries; it's found from any pack using it.
    const shared = flagDirectory.flags.find((flag) => flag.p === 'former-countries')!;
    expect(shelfFlags(Object.fromEntries([on(shared.p, shared.r)]))[0].flag.a).toBe(shared.a);
  });

  test('summary counts flags by level and pack', () => {
    const summary = shelfSummary(new Set(['Countries/France', 'Countries/Japan']), flagDirectory);
    expect(summary.caught.size).toBe(2);
    expect(summary.byLevel[NicheLevel.Mainstream].caught).toBe(2);
    expect(summary.packs['world-countries'].caught).toBe(2);
    expect(summary.completedPacks).toBe(0);
  });

  test('every flag in a pack completes it', () => {
    const [packID, assets] = Object.entries(flagDirectory.packs).sort((a, b) => a[1].length - b[1].length)[0];
    const summary = shelfSummary(new Set(assets), flagDirectory);
    expect(summary.packs[packID]).toEqual({ caught: assets.length, total: assets.length });
    expect(summary.completedPacks).toBeGreaterThanOrEqual(1);
  });

  test('shelf achievements', () => {
    const singular = flagDirectory.flags.find((flag) => levelOf(flag) === NicheLevel.UltraNiche)!;
    const shelf = Object.fromEntries([on('world-countries', 'FR'), on(singular.p, singular.r)]);
    const stats = computeStats({ reviews: [], results: [], favourites: 2, packSizes: {}, shelf: shelfStats(shelf) });
    const earned = newlyEarned(stats, new Set()).map((a) => a.id);
    expect(earned).toEqual(expect.arrayContaining(['shelf-1', 'shelf-singular']));
    expect(earned).not.toContain('favourites-10');
    expect(ACHIEVEMENTS.filter((a) => a.id.startsWith('shelf-'))).toHaveLength(4);
  });

  test('shelf depth averages your deepest finds', () => {
    expect(shelfDepth(new Set(), flagDirectory)).toEqual({ depth: 0, level: NicheLevel.Mainstream, next: NicheLevel.OffTheBeatenTrack, toNext: 20 });
    const deepest = flagDirectory.flags.slice(-10);
    const result = shelfDepth(new Set([...deepest.map((f) => f.a), 'Countries/France']), flagDirectory);
    expect(result.depth).toBe(Math.round(deepest.reduce((sum, f) => sum + f.s, 0) / 10));
    expect(result.level).toBe(NicheLevel.UltraNiche);
    expect(result.next).toBeNull();
  });
});
