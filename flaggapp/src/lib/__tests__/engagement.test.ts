import { ACHIEVEMENTS, computeStats, emptyStats, newlyEarned } from '../achievements';
import { DailyChallenge, flagOfTheDay, recentDays, streakSummary } from '../daily';
import { makeNicheProfile, NicheIndex, NicheLevel, profileTitle, reachedLevel } from '../niche';
import { createQuiz, currentQuestion, giveUp, advance } from '../quiz';
import type { QuizResult } from '../records';
import { catalogEntries, catalogEntry, dailyFlags, loadPack, entryLevel } from '@/data/catalog';
import { addDays } from '../random';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

describe('streaks', () => {
  const now = at(2026, 10, 21);
  const day = (offset: number, hour = 12) => addDays(at(2026, 10, 21, hour), offset).getTime();

  test('the current streak counts back from today', () => {
    const summary = streakSummary([day(0), day(-1), day(-2, 23), day(-5)], now);
    expect(summary).toEqual({ current: 3, longest: 3, practisedToday: true });
  });

  test('a streak survives until the end of today', () => {
    expect(streakSummary([day(-1), day(-2)], now)).toEqual({ current: 2, longest: 2, practisedToday: false });
  });

  test('a missed day breaks the streak', () => {
    const summary = streakSummary([day(-2), day(-3)], now);
    expect(summary.current).toBe(0);
    expect(summary.longest).toBe(2);
  });

  test('recent days', () => {
    expect(recentDays([day(0), day(-6)], 7, now)).toEqual([true, false, false, false, false, false, true]);
  });
});

describe('daily challenge', () => {
  const pack = loadPack(DailyChallenge.fallbackPackID)!;
  const monday = at(2026, 10, 19);

  test('same day, same flags; different day, different flags', () => {
    const first = DailyChallenge.regions(pack, monday).map((r) => r.id);
    expect(first).toHaveLength(DailyChallenge.questionCount);
    expect(new Set(first).size).toBe(first.length);
    expect(DailyChallenge.regions(pack, at(2026, 10, 19, 18)).map((r) => r.id)).toEqual(first);
    expect(DailyChallenge.regions(pack, at(2026, 10, 20)).map((r) => r.id)).not.toEqual(first);
  });

  test('modes rotate', () => {
    const modes = [0, 1, 2, 3].map((offset) => DailyChallenge.mode(addDays(monday, offset)));
    expect(new Set(modes)).toEqual(new Set(DailyChallenge.modes));
  });

  test('the week climbs the nicheness ladder', () => {
    const week = [0, 1, 2, 3, 4, 5, 6].map((offset) => DailyChallenge.level(addDays(monday, offset)));
    expect(week).toEqual([NicheLevel.Mainstream, NicheLevel.OffTheBeatenTrack, NicheLevel.Niche, NicheLevel.VeryNiche,
      NicheLevel.UltraNiche, NicheLevel.Niche, NicheLevel.OffTheBeatenTrack]);
    week.forEach((level, offset) => {
      const date = addDays(monday, offset);
      const id = DailyChallenge.packID(date, catalogEntries);
      expect(DailyChallenge.packID(addDays(date, 0), catalogEntries)).toBe(id);
      const entry = catalogEntry(id)!;
      expect(entryLevel(entry)).toBe(level);
      expect(entry.regionCount ?? 0).toBeGreaterThanOrEqual(DailyChallenge.minimumFlags);
      const dayPack = loadPack(id)!;
      const regions = DailyChallenge.regions(dayPack, date);
      expect(regions).toHaveLength(DailyChallenge.questionCount);
      expect(['flagToName', 'nameToFlag', 'typeName', 'findOnMap']).toContain(DailyChallenge.config(date, dayPack, regions).mode);
    });
  });

  test('falls back without packs', () => {
    expect(DailyChallenge.packID(monday, [])).toBe(DailyChallenge.fallbackPackID);
  });

  test('a session asks exactly the chosen flags, in order, without retries', () => {
    const regions = DailyChallenge.regions(pack, monday);
    let state = createQuiz(pack, pack.regions, DailyChallenge.config(monday, pack, regions), {});
    expect(state.questions.map((q) => q.answer.id)).toEqual(regions.map((r) => r.id));
    [state] = giveUp(state);
    state = advance(state);
    expect(state.questions).toHaveLength(regions.length);
    expect(currentQuestion(state)).not.toBeNull();
  });
});

describe('flag of the day', () => {
  test('stable within a day and different the next', () => {
    expect(dailyFlags.length).toBeGreaterThan(200);
    const date = at(2026, 10, 21, 9);
    const flag = flagOfTheDay(date, dailyFlags)!;
    expect(flagOfTheDay(at(2026, 10, 21, 20), dailyFlags)).toEqual(flag);
    expect(flagOfTheDay(at(2026, 10, 22), dailyFlags)).not.toEqual(flag);
  });

  test('every flag is shown before any repeats', () => {
    const start = at(2026, 1, 1);
    const shown = dailyFlags.map((_, i) => flagOfTheDay(addDays(start, i), dailyFlags)!.asset);
    expect(new Set(shown).size).toBe(dailyFlags.length);
  });
});

describe('achievements', () => {
  test('stats and unlocks', () => {
    const now = at(2026, 10, 21).getTime();
    const result = (overrides: Partial<QuizResult>): QuizResult => ({
      syncID: Math.random().toString(), packID: 'a', mode: 'flagToName', correct: 0, total: 0, bestStreak: 0,
      date: now, isDaily: false, isSprint: false, ...overrides,
    });
    const results = [
      result({ mode: 'typeName', correct: 10, total: 10, bestStreak: 10 }),
      result({ packID: 'b', correct: 22, total: 25, bestStreak: 9, date: now - 86_400_000, isSprint: true }),
      result({ mode: 'study', correct: 5, total: 8, date: now - 2 * 86_400_000 }),
      result({ packID: 'w', mode: 'findOnMap', correct: 7, total: 10, bestStreak: 4, isDaily: true }),
    ];
    const stats = computeStats({ reviews: [], results, favourites: 3, packSizes: {}, now: new Date(now) });
    expect(stats.quizzesPlayed).toBe(3);
    expect(stats.perfectRounds).toBe(1);
    expect(stats.bestSprint).toBe(22);
    expect(stats.bestTypingStreak).toBe(10);
    expect(stats.studySessions).toBe(1);
    expect(stats.dailyChallenges).toBe(1);
    expect(stats.longestStreak).toBe(3);
    const earned = new Set(newlyEarned(stats, new Set(['first-quiz'])).map((a) => a.id));
    for (const id of ['perfect-round', 'streak-3', 'sprint-20', 'typing-10', 'daily-1']) expect(earned).toContain(id);
    expect(earned).not.toContain('first-quiz');
    expect(earned).not.toContain('streak-7');
  });

  test('achievement IDs are unique', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  test('nicheness achievements and profile', () => {
    const index = new NicheIndex({
      total: 300,
      flags: { 'p/a': [10, 1], 'p/b': [45, 120], 'p/c': [85, 250], 'p/d': [99, 300], 'p/e': [70, 0] },
    });
    const stats = { ...emptyStats(), knownByLevel: { [NicheLevel.UltraNiche]: 10 }, deepCuts: 1 };
    const earned = new Set(newlyEarned(stats, new Set()).map((a) => a.id));
    expect(earned).toContain('niche-5');
    expect(earned).toContain('deep-cut');
    expect(earned).not.toContain('niche-4');

    const profile = makeNicheProfile(['p/a', 'p/c', 'p/d', 'p/e', 'missing'], index);
    expect(profile.known).toEqual({ [NicheLevel.Mainstream]: 1, [NicheLevel.UltraNiche]: 2 });
    expect(profile.nichestKey).toBe('p/d');
    expect(profile.deepCuts).toBe(2);
    expect(reachedLevel(profile)).toBeNull();
    expect(profileTitle(profile)).toBe('Flag Curious');
  });
});
