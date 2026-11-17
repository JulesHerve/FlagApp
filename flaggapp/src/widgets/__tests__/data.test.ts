import { flagOfTheDay } from '@/lib/daily';
import type { DailyFlag } from '@/data/types';

import { flagWidgetData, streakWidgetData } from '../data';

const flags: DailyFlag[] = [
  { name: 'Argentina', asset: 'Countries/Argentina', packID: 'world-countries', regionID: 'AR', packTitle: 'Countries', niche: 2.4, nicheRank: 17 },
  { name: 'Bhutan', asset: 'Countries/Bhutan', packID: 'world-countries', regionID: 'BT', packTitle: 'Countries', niche: 43, nicheRank: 900 },
  { name: 'Sark', asset: 'Crown/Sark', packID: 'territories', regionID: 'SARK', packTitle: 'Territories', niche: 91 },
];
const tones = { 'Countries/Argentina': '75ADDFi', 'Countries/Bhutan': 'FFC200i' };

describe('flagWidgetData', () => {
  it('shows the same flag as the app on the same day', () => {
    const day = new Date(2026, 10, 17, 9);
    expect(flagWidgetData(day, flags, tones, 1000)?.name).toBe(flagOfTheDay(day, flags)?.name);
  });

  it('works out depth, level, ladder, percentile, colours and link', () => {
    for (let d = 0; d < 6; d++) {
      const day = new Date(2026, 10, 17 + d);
      const data = flagWidgetData(day, flags, tones, 1000)!;
      if (data.name === 'Bhutan') {
        expect(data).toMatchObject({ depth: 43, levelTitle: 'Niche', ladderSteps: 3, percentile: 90, background: '#FFC200', text: '#141312' });
        expect(data.uri).toBe('flagapp://region?packId=world-countries&regionId=BT');
      }
      if (data.name === 'Sark') {
        // Unranked and without a tone: no percentile, Sable field with white text.
        expect(data).toMatchObject({ depth: 91, levelTitle: 'Singular', ladderSteps: 5, percentile: 0, background: '#141312', text: '#FFFFFF' });
      }
    }
  });

  it('is empty without flags', () => {
    expect(flagWidgetData(new Date(), [], tones, 0)).toBeNull();
  });
});

describe('streakWidgetData', () => {
  const now = new Date(2026, 10, 17, 20); // a Tuesday evening
  const daysAgo = (n: number) => new Date(2026, 10, 17 - n, 12).getTime();

  it('counts the streak, the week and the next goal', () => {
    const data = streakWidgetData([daysAgo(0), daysAgo(1), daysAgo(2), daysAgo(5)], now);
    expect(data).toMatchObject({ current: 3, practisedToday: true, started: true, nextGoal: '4 days to On Fire' });
    expect(data.week).toEqual([false, true, false, false, true, true, true]);
    expect(data.weekLetters).toEqual(['W', 'T', 'F', 'S', 'S', 'M', 'T']);
  });

  it("keeps yesterday's streak alive until today ends", () => {
    const data = streakWidgetData([daysAgo(1), daysAgo(2)], now);
    expect(data).toMatchObject({ current: 2, practisedToday: false, nextGoal: '1 day to Warming Up' });
  });

  it('asks for a first quiz when there is nothing yet', () => {
    expect(streakWidgetData([], now)).toMatchObject({ current: 0, started: false });
  });
});
