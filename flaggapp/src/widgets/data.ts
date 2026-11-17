import { flagOfTheDay, recentDays, streakSummary } from '@/lib/daily';
import { decodeTone } from '@/lib/flagTone';
import { levelForScore, NICHE_INFO, NicheLevel } from '@/lib/niche';
import { addDays } from '@/lib/random';
import type { DailyFlag } from '@/data/types';

/**
 * What the Android home-screen widgets show, worked out from the same code the app uses, so a
 * widget and the app never disagree. (The iPhone widgets in targets/widget do the same in
 * Swift from data written by tools/widget_data.mjs.)
 */

export interface FlagWidgetData {
  name: string;
  asset: string;
  /** Depth 0–100 and its level, as on the flag's page. */
  depth: number;
  levelTitle: string;
  /** 1 (Known) to 5 (Singular): how much of the depth ladder is filled. */
  ladderSteps: number;
  /** Share of ranked flags less niche than this one; 0 when it isn't ranked. */
  percentile: number;
  background: string;
  text: string;
  /** The flag's page in the app. */
  uri: string;
}

const INK = '#141312';

export function flagWidgetData(
  now: Date,
  flags: readonly DailyFlag[],
  tones: Record<string, string>,
  rankedFlags: number,
): FlagWidgetData | null {
  const flag = flagOfTheDay(now, flags);
  if (!flag) return null;
  const depth = Math.round(flag.niche ?? 0);
  const level = levelForScore(depth);
  const tone = tones[flag.asset] ? decodeTone(tones[flag.asset]) : { background: INK, text: 'white' as const };
  return {
    name: flag.name,
    asset: flag.asset,
    depth,
    levelTitle: NICHE_INFO[level].title,
    ladderSteps: level - NicheLevel.Mainstream + 1,
    percentile: flag.nicheRank && rankedFlags > 0
      ? Math.min(99, Math.max(1, Math.round((flag.nicheRank / rankedFlags) * 100)))
      : 0,
    background: tone.background,
    text: tone.text === 'ink' ? INK : '#FFFFFF',
    uri: `flagapp://region?packId=${encodeURIComponent(flag.packID)}&regionId=${encodeURIComponent(flag.regionID)}`,
  };
}

export interface StreakWidgetData {
  current: number;
  longest: number;
  practisedToday: boolean;
  /** The last seven days, oldest first, and their weekday letters. */
  week: boolean[];
  weekLetters: string[];
  /** "2 days to On Fire": the next streak goal, named like the app's achievements. */
  nextGoal: string | null;
  /** False before the first quiz, when there's nothing to show yet. */
  started: boolean;
}

const GOALS: [number, string][] = [
  [3, 'Warming Up'], [7, 'On Fire'], [14, 'a 14-day streak'], [30, 'Unstoppable'],
  [50, 'a 50-day streak'], [100, 'a 100-day streak'], [365, 'a year-long streak'],
];

export function streakWidgetData(activityDates: readonly number[], now: Date): StreakWidgetData {
  const summary = streakSummary(activityDates, now);
  const goal = GOALS.find(([days]) => days > summary.current);
  const left = goal ? goal[0] - summary.current : 0;
  return {
    current: summary.current,
    longest: summary.longest,
    practisedToday: summary.practisedToday,
    week: recentDays(activityDates, 7, now),
    weekLetters: Array.from({ length: 7 }, (_, i) => 'SMTWTFS'[addDays(now, i - 6).getDay()]),
    nextGoal: goal ? `${left} day${left === 1 ? '' : 's'} to ${goal[1]}` : null,
    started: activityDates.length > 0,
  };
}
