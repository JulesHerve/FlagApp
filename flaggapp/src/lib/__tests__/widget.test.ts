import { dailyFlags } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import { widgetFavourites } from '@/data/widgetFavourites';

import { flagOfTheDay } from '../daily';
import { addDays } from '../random';

/** The widget's data (targets/widget/assets/flags.json, from tools/widget_data.mjs). */
const widget: { flags: { name: string; image: string; packID: string; regionID: string }[] } = require('../../../targets/widget/assets/flags.json');
const images: Record<string, string> = require('../../../targets/widget/images.json');

/** What FlagOfTheDay.swift does: today's day number (since 1 Jan 2001), modulo the list. */
function widgetFlag(date: Date) {
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2001, 0, 1)) / 86_400_000);
  const n = widget.flags.length;
  return widget.flags[((day % n) + n) % n];
}

test('the widget shows the same flag as the app, every day', () => {
  expect(widget.flags).toHaveLength(dailyFlags.length);
  const start = new Date(2026, 0, 1, 12);
  for (let i = 0; i < 2 * dailyFlags.length; i++) {
    const date = addDays(start, i);
    const app = flagOfTheDay(date, dailyFlags)!;
    const shown = widgetFlag(date);
    expect([shown.packID, shown.regionID, shown.name]).toEqual([app.packID, app.regionID, app.name]);
  }
});

test('every widget flag has a bundled image', () => {
  for (const flag of widget.flags) expect(images[flag.image]).toMatch(/^\.\.\/\.\.\/assets\/flags\/.+\.png$/);
});

// Node's fs, for reading the Swift source (the app's TypeScript setup has no Node types).
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (path: string, encoding: 'utf8') => string };

/** The Flag Facts widget's data (targets/widget/assets/facts.json, from tools/widget_data.mjs). */
type Fact = { name: string; asset: string; of: string; fact: string; category: string; background: string; inkText: boolean; shaped: boolean; ratio: number; spare: number };
const facts: Fact[] = require('../../../targets/widget/assets/facts.json').flags;

test('every flag in the app has one fact in the Flag Facts widget', () => {
  expect(facts.map((flag) => flag.asset).sort()).toEqual(flagDirectory.flags.map((flag) => flag.a).sort());
  for (const flag of facts) {
    expect(flag.name).not.toBe('');
    expect(flag.fact).not.toBe('');
    // Longer ones don't fit the small widget.
    expect(flag.fact.length).toBeLessThanOrEqual(90);
    expect(flag.background).toMatch(/^[0-9A-F]{6}$/);
    // FactLayout.swift lays the flag out from its proportions.
    expect(flag.ratio).toBeGreaterThan(0);
    expect(flag.spare).toBeGreaterThanOrEqual(0);
    expect(flag.spare).toBeLessThanOrEqual(0.15);
  }
});

test('Flag Facts has flags for each category the widget offers', () => {
  const swift = readFileSync(`${__dirname}/../../../targets/widget/FactDeck.swift`, 'utf8');
  const offered = swift.match(/case (all, .+)/)![1].split(', ').filter((name: string) => name !== 'all');
  expect([...new Set(facts.map((flag) => flag.category))].sort()).toEqual([...offered].sort());
});

test('Favourite Flags gets every field the widget reads, as Flag of the Day has it', () => {
  const swift = readFileSync(`${__dirname}/../../../targets/widget/FlagOfTheDay.swift`, 'utf8');
  const fields = [...swift.match(/struct DailyFlag: Decodable \{([\s\S]+?)\n\}/)![1].matchAll(/^ {2}(?:let|var) (\w+)/gm)].map((m) => m[1]);
  // Every flag that has been the flag of the day, as favourites: the app must describe each the same way.
  const flags = widget.flags as unknown as { name: string; packID: string; regionID: string; depth: number; background: string; level: string; percentile: number; inkText: boolean; image: string }[];
  const favourites = Object.fromEntries(flags.map((flag, i) => [`${flag.packID}/${flag.regionID}`, { packID: flag.packID, regionID: flag.regionID, createdAt: 1000 - i }]));
  const own = new Set(flagDirectory.flags.map((flag) => `${flag.p}/${flag.r}`));
  expect(flags.filter((flag) => own.has(`${flag.packID}/${flag.regionID}`)).length).toBeGreaterThan(300);
  const sent = widgetFavourites(favourites);
  expect(sent).toHaveLength(flags.length);
  sent.forEach((favourite, i) => {
    expect(Object.keys(favourite).sort()).toEqual([...fields].sort());
    const { image, name, depth, level, percentile, background, inkText, packID, regionID } = flags[i];
    expect(favourite).toMatchObject({ image, background, inkText, packID, regionID });
    // A flag that's in several packs has the best-known one's name and depth, as on Favourites.
    if (own.has(`${packID}/${regionID}`)) expect(favourite).toMatchObject({ name, depth, level, percentile });
    expect(`../../assets/flags/${favourite.asset}.png`).toBe(images[image]);
  });
});

test('Favourite Flags is newest first, and empty without favourites', () => {
  expect(widgetFavourites({})).toEqual([]);
  const record = (regionID: string, createdAt: number) => ({ packID: 'us-states', regionID, createdAt });
  expect(widgetFavourites({ a: record('US-OH', 1), b: record('US-NM', 2) }).map((flag) => flag.name)).toEqual(['New Mexico', 'Ohio']);
});
