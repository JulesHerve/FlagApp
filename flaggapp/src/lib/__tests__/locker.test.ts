import { findRegion } from '@/data/catalog';
import { flagImages } from '@/data/generated/flags';
import { directoryFlag, flagDirectory, flagSignatures, lockerStats } from '@/data/locker';

import { ACHIEVEMENTS, computeStats, newlyEarned } from '../achievements';
import { COLOUR_NAMES, colourBin, decodeSignature, encodeSignature, SAMPLE_HEIGHT, SAMPLE_WIDTH, signatureFromPixels, similarity } from '../flagColours';
import { dexNumber, levelOf, lockerSummary, rankMatches, searchDirectory, shelfDepth, type Catch } from '../locker';
import { NicheLevel } from '../niche';
import { seededRandom } from '../random';

type RGB = [number, number, number];

/** A fake photo: `paint(x, y)` (0-1 coordinates) gives the colour, plus some camera noise. */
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
const japan = photo((x, y) => ((x - 0.5) ** 2 * 2.25 + (y - 0.5) ** 2 < 0.09 ? red : white), 3);

const topAssets = (signature: ReturnType<typeof photo>, limit = 6) =>
  rankMatches(signature, flagDirectory, flagSignatures, limit).map((match) => match.flag.a);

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

  test('photos of well-known flags suggest the right flag', () => {
    expect(topAssets(france)).toContain('Countries/France');
    expect(topAssets(germany)).toContain('Countries/Germany');
    expect(topAssets(japan)).toContain('Countries/Japan');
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

describe('locker', () => {
  const catchOf = (asset: string, id = asset): Catch => {
    const flag = directoryFlag(asset)!;
    return { id, asset, packID: flag.p, regionID: flag.r, caughtAt: 0, photo: null, place: null };
  };

  test('summary counts different flags, by level and pack', () => {
    const catches = [catchOf('Countries/France'), catchOf('Countries/France', 'again'), catchOf('Countries/Japan')];
    const summary = lockerSummary(catches, flagDirectory);
    expect(summary.caught.size).toBe(2);
    expect(summary.byLevel[NicheLevel.Mainstream].caught).toBe(2);
    expect(summary.packs['world-countries'].caught).toBe(2);
    expect(summary.completedPacks).toBe(0);
  });

  test('catching every flag in a pack completes it', () => {
    const [packID, assets] = Object.entries(flagDirectory.packs).sort((a, b) => a[1].length - b[1].length)[0];
    const summary = lockerSummary(assets.map((asset) => catchOf(asset)), flagDirectory);
    expect(summary.packs[packID]).toEqual({ caught: assets.length, total: assets.length });
    expect(summary.completedPacks).toBeGreaterThanOrEqual(1);
  });

  test('catch achievements', () => {
    const singular = flagDirectory.flags.find((flag) => levelOf(flag) === NicheLevel.UltraNiche)!;
    const catches = Object.fromEntries([catchOf('Countries/France'), catchOf(singular.a)].map((c) => [c.id, c]));
    const stats = computeStats({ reviews: [], results: [], favourites: 0, packSizes: {}, locker: lockerStats(catches) });
    const earned = newlyEarned(stats, new Set()).map((a) => a.id);
    expect(earned).toEqual(expect.arrayContaining(['catch-1', 'catch-legendary']));
    expect(earned).not.toContain('catch-25');
    expect(ACHIEVEMENTS.filter((a) => a.id.startsWith('catch-'))).toHaveLength(5);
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
