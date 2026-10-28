import { isQuizzable, type Pack, type Region } from '@/data/regions';
import type { CatalogEntry, DailyFlag } from '@/data/types';

import { levelFromNumber, NicheLevel } from './niche';
import { defaultQuizConfig, gameModesFor, type GameMode, type QuizConfig } from './quiz';
import { compareTuples, dayNumber, daySeed, seededRandom, shuffled } from './random';

/**
 * Ten flags a day, the same for everyone. The week climbs the nicheness ladder, from a
 * Mainstream pack on Monday to an Ultra Niche one on "Niche Friday", then eases off over
 * the weekend. It's free whatever the pack's level: a daily taste of the deeper levels.
 * The game mode rotates daily too.
 */
export const DailyChallenge = {
  /** Used if no pack fits the day's level. */
  fallbackPackID: 'world-countries',
  questionCount: 10,
  /** Packs with fewer flags than this are left out, so a challenge never repeats a flag. */
  minimumFlags: 15,
  modes: ['flagToName', 'nameToFlag', 'typeName', 'findOnMap'] as GameMode[],

  mode(date: Date): GameMode {
    const count = DailyChallenge.modes.length;
    return DailyChallenge.modes[((dayNumber(date) % count) + count) % count];
  },

  level(date: Date): NicheLevel {
    switch (date.getDay()) {
      case 1: // Monday
        return NicheLevel.Mainstream;
      case 2:
        return NicheLevel.OffTheBeatenTrack;
      case 3:
        return NicheLevel.Niche;
      case 4:
        return NicheLevel.VeryNiche;
      case 5: // Friday
        return NicheLevel.UltraNiche;
      case 6: // Saturday
        return NicheLevel.Niche;
      default: // Sunday
        return NicheLevel.OffTheBeatenTrack;
    }
  },

  /** The day's pack: one at the day's level, picked the same way on every device. */
  packID(date: Date, entries: readonly CatalogEntry[]): string {
    const level = DailyChallenge.level(date);
    const candidates = entries
      .filter((entry) => entry.available && levelFromNumber(entry.level) === level && (entry.regionCount ?? 0) >= DailyChallenge.minimumFlags)
      .map((entry) => entry.id)
      .sort();
    if (candidates.length === 0) return DailyChallenge.fallbackPackID;
    const random = seededRandom(daySeed(dayNumber(date), 0x9e3779b97f4a7c15n));
    return candidates[Math.floor(random() * candidates.length)];
  },

  /** A mix from the pack's best-known, middle and most niche thirds: 3, 4 and 3 flags. */
  regions(pack: Pack, date: Date): Region[] {
    const random = seededRandom(daySeed(dayNumber(date), 0x2545f4914f6cdd1dn));
    const pool = pack.regions
      .filter(isQuizzable)
      .sort((a, b) => compareTuples([a.niche ?? a.difficulty, a.id], [b.niche ?? b.difficulty, b.id]));
    const third = Math.floor(pool.length / 3);
    const bands = [pool.slice(0, third), pool.slice(third, pool.length - third), pool.slice(pool.length - third)];
    const picked: Region[] = [];
    bands.forEach((band, i) => picked.push(...shuffled(band, random).slice(0, [3, 4, 3][i])));
    const rest = shuffled(pool.filter((region) => !picked.includes(region)), random);
    picked.push(...rest.slice(0, Math.max(0, DailyChallenge.questionCount - picked.length)));
    return shuffled(picked.slice(0, DailyChallenge.questionCount), random);
  },

  config(date: Date, pack: Pack, regions: readonly Region[]): QuizConfig {
    const mode = DailyChallenge.mode(date);
    return defaultQuizConfig({
      mode: gameModesFor(pack).includes(mode) ? mode : 'flagToName',
      questionCount: regions.length,
      retryMistakes: false,
      isDaily: true,
      fixedRegionIDs: regions.map((region) => region.id),
    });
  },
};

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
