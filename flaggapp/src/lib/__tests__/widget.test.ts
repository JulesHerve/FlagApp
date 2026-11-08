import { dailyFlags } from '@/data/catalog';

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
