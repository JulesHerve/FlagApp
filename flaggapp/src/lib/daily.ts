import { isQuizzable, type Pack, type Region } from '@/data/regions';
import type { DailyFlag } from '@/data/types';
import { t } from '@/i18n';

import type { DirectoryFlag } from './directory';
import { levelForScore, NicheLevel } from './niche';
import type { QuizResult } from './records';
import { defaultQuizConfig, type GameMode, type QuizConfig } from './quiz';
import { compareTuples, dayNumber, daySeed, seededRandom, shuffled } from './random';

/**
 * The daily challenge at your level. Your daily depth starts at 15 (Known flags) and moves
 * after every daily challenge: 4.5 points deeper for a perfect round, shallower when a
 * round goes badly (70% keeps it where it is). Each day's ten flags come from every pack:
 * three a little below your depth, four at it and three a little beyond, so it gets harder
 * as you get better. Only past days count, so the challenge doesn't change during the day.
 *
 * Hard is a second round each day: 20 points deeper than your depth, always typed. It keeps
 * your streak but doesn't move your depth.
 */
export const AdaptiveDaily = {
  startDepth: 15,
  /** Depth points per point of accuracy away from 70%. */
  sensitivity: 15,
  /** Flags in the pool that aren't asked, as wrong options for multiple choice. */
  distractors: 30,
  modes: ['flagToName', 'nameToFlag', 'typeName'] as GameMode[],
  /** How much deeper Hard goes than your depth. */
  hardOffset: 20,

  /** The depth of today's Hard round. */
  hardDepth(depth: number): number {
    return Math.min(95, depth + AdaptiveDaily.hardOffset);
  },

  /** Your daily depth on a given day, from the daily challenges you played before it. */
  depth(results: readonly QuizResult[], date: Date): number {
    const today = dayNumber(date);
    const byDay = new Map<number, QuizResult>();
    for (const result of results) {
      const day = dayNumber(new Date(result.date));
      if (result.isDaily && !result.isHard && result.total > 0 && day < today && !byDay.has(day)) byDay.set(day, result);
    }
    let depth = AdaptiveDaily.startDepth;
    for (const day of [...byDay.keys()].sort((a, b) => a - b)) {
      const result = byDay.get(day)!;
      depth += (result.correct / result.total - 0.7) * AdaptiveDaily.sensitivity;
      depth = Math.max(5, Math.min(95, depth));
    }
    return Math.round(depth);
  },

  mode(date: Date, hard = false): GameMode {
    if (hard) return 'typeName';
    const count = AdaptiveDaily.modes.length;
    return AdaptiveDaily.modes[((dayNumber(date) % count) + count) % count];
  },

  /**
   * Today's ten flags at a depth, as directory entries: three just below it, four at it,
   * three just beyond, at most two from any one pack. The same for everyone at that depth.
   */
  pick(flags: readonly DirectoryFlag[], depth: number, date: Date): { asked: DirectoryFlag[]; pool: DirectoryFlag[] } {
    const random = seededRandom(daySeed(dayNumber(date), 0x2545f4914f6cdd1dn + BigInt(depth)));
    // One flag per name, so two "Georgia"s can't both turn up in one round.
    const names = new Set<string>();
    const sorted = [...flags].sort((a, b) => compareTuples([a.s, a.a], [b.s, b.a])).filter((f) => {
      const name = (f.e ?? f.n).toLowerCase();
      if (names.has(name)) return false;
      names.add(name);
      return true;
    });
    const band = (low: number, high: number, widen = 0) => sorted.filter((f) => f.s >= low - widen && f.s < high + widen);
    const asked: DirectoryFlag[] = [];
    const perPack = new Map<string, number>();
    const take = (candidates: DirectoryFlag[], count: number) => {
      for (const flag of shuffled(candidates, random)) {
        if (count === 0) break;
        if (asked.includes(flag) || (perPack.get(flag.p) ?? 0) >= 2) continue;
        asked.push(flag);
        perPack.set(flag.p, (perPack.get(flag.p) ?? 0) + 1);
        count -= 1;
      }
      return count;
    };
    const plan: [number, number, number][] = [[depth - 14, depth - 4, 3], [depth - 4, depth + 4, 4], [depth + 4, depth + 14, 3]];
    for (const [low, high, count] of plan) {
      let left = count;
      for (let widen = 0; left > 0 && widen <= 40; widen += 5) left = take(band(low, high, widen), left);
    }
    const pool = shuffled(band(depth - 15, depth + 15).filter((f) => !asked.includes(f)), random).slice(0, AdaptiveDaily.distractors);
    return { asked: shuffled(asked, random), pool };
  },

  /**
   * Today's round, ready to play (see buildMixedRound).
   */
  build(flags: readonly DirectoryFlag[], depth: number, date: Date, load: (packID: string) => Pack | null, hard = false): {
    pack: Pack; regions: Region[]; config: QuizConfig; level: NicheLevel; packIDs: string[];
  } {
    const { asked, pool } = AdaptiveDaily.pick(flags, depth, date);
    const round = buildMixedRound(asked, pool, load, 'daily', t('Daily challenge'), {
      mode: AdaptiveDaily.mode(date, hard), isDaily: true, isHard: hard,
    });
    return { ...round, level: levelForScore(depth), packIDs: [...new Set(asked.map((f) => f.p))] };
  },
};

/**
 * A round of flags from many packs as a pack the quiz can play (the daily challenge, a duel):
 * the asked flags, and the wrong options, taken from their own packs, each remembering where
 * it came from so progress, favourites and the review at the end go to the real pack.
 */
export function buildMixedRound(
  asked: readonly DirectoryFlag[],
  pool: readonly DirectoryFlag[],
  load: (packID: string) => Pack | null,
  id: string,
  title: string,
  overrides: Partial<QuizConfig>,
): { pack: Pack; regions: Region[]; config: QuizConfig } {
  const ignored = new Set<string>();
  const toRegion = (flag: DirectoryFlag): Region | null => {
    const source = load(flag.p);
    const region = source?.regions.find((r) => r.id === flag.r);
    if (!source || !region || !isQuizzable(region)) return null;
    source.ignoredWords.forEach((word) => ignored.add(word));
    return { ...region, id: `${flag.p}~${flag.r}`, sourcePackID: flag.p, sourceRegionID: flag.r, polygons: [], label: null };
  };
  const regions = asked.map(toRegion).filter((r): r is Region => r != null);
  const distractors = pool.map(toRegion).filter((r): r is Region => r != null);
  const pack: Pack = {
    id, version: 1, title, category: id,
    camera: { center: [20, 0], span: [140, 360] }, ignoredWords: [...ignored], hasMap: false, attribution: [],
    regions: [...regions, ...distractors],
  };
  const config = defaultQuizConfig({
    questionCount: regions.length, retryMistakes: false, fixedRegionIDs: regions.map((r) => r.id), ...overrides,
  });
  return { pack, regions: pack.regions, config };
}

export interface StreakSummary {
  /** Days in the current run. Still counts yesterday's run until today ends. */
  current: number;
  longest: number;
  practisedToday: boolean;
}

/** Consecutive days with at least one finished quiz or study session. */
export function streakSummary(activityDates: readonly number[], now = new Date()): StreakSummary {
  const days = new Set(activityDates.map((date) => dayNumber(new Date(date))));
  const today = dayNumber(now);
  const practisedToday = days.has(today);
  let current = 0;
  for (let day = practisedToday ? today : today - 1; days.has(day); day--) current += 1;
  let longest = 0;
  for (const start of days) {
    if (days.has(start - 1)) continue;
    let length = 1;
    while (days.has(start + length)) length += 1;
    longest = Math.max(longest, length);
  }
  return { current, longest, practisedToday };
}

/** Whether each of the last `count` days (oldest first) had practice. */
export function recentDays(activityDates: readonly number[], count = 7, now = new Date()): boolean[] {
  const days = new Set(activityDates.map((date) => dayNumber(new Date(date))));
  const today = dayNumber(now);
  return Array.from({ length: count }, (_, i) => days.has(today - (count - 1 - i)));
}

/**
 * The flag of the day: walks a fixed shuffle of the list one step per day, so flags don't
 * repeat until every one has been shown.
 */
export function flagOfTheDay(date: Date, flags: readonly DailyFlag[]): DailyFlag | null {
  if (flags.length === 0) return null;
  const order = shuffled([...flags].sort((a, b) => (a.asset < b.asset ? -1 : 1)), seededRandom(0xf1a6n));
  const day = dayNumber(date);
  return order[((day % order.length) + order.length) % order.length];
}
