import { ACHIEVEMENTS, computeStats, emptyStats, newlyEarned } from '../achievements';
import { AdaptiveDaily, flagOfTheDay, recentDays, streakSummary } from '../daily';
import { makeNicheProfile, NicheIndex, NicheLevel, profileTitle, reachedLevel } from '../niche';
import { createQuiz, currentQuestion, giveUp, advance } from '../quiz';
import type { QuizResult } from '../records';
import { dailyFlags, loadPack } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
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
  const monday = at(2026, 10, 19);
  const daily = (offset: number, correct: number, total = 10): QuizResult => ({
    syncID: String(offset), packID: 'daily', mode: 'flagToName', correct, total, bestStreak: 0,
    date: addDays(monday, offset).getTime(), isDaily: true, isSprint: false,
  });
  const build = (depth: number, date = monday) => AdaptiveDaily.build(flagDirectory.flags, depth, date, loadPack);

  test('your depth starts shallow, goes deeper with good rounds and shallower with bad ones', () => {
    expect(AdaptiveDaily.depth([], monday)).toBe(AdaptiveDaily.startDepth);
    const good = [daily(-3, 10), daily(-2, 10), daily(-1, 9)];
    expect(AdaptiveDaily.depth(good, monday)).toBeGreaterThan(AdaptiveDaily.startDepth + 8);
    expect(AdaptiveDaily.depth([daily(-2, 2), daily(-1, 3)], monday)).toBeLessThan(AdaptiveDaily.startDepth);
    // Today's own round doesn't move today's challenge.
    expect(AdaptiveDaily.depth([...good, daily(0, 0)], monday)).toBe(AdaptiveDaily.depth(good, monday));
    // Clamped, however many perfect rounds.
    expect(AdaptiveDaily.depth(Array.from({ length: 120 }, (_, i) => daily(-120 + i, 10)), monday)).toBe(95);
  });

  test('Hard goes deeper, is always typed and leaves your depth alone', () => {
    const good = [daily(-3, 10), daily(-2, 10), daily(-1, 9)];
    const hardRound = { ...daily(-1, 0), syncID: 'hard', isHard: true };
    expect(AdaptiveDaily.depth([...good, hardRound], monday)).toBe(AdaptiveDaily.depth(good, monday));
    expect(AdaptiveDaily.hardDepth(30)).toBe(30 + AdaptiveDaily.hardOffset);
    expect(AdaptiveDaily.hardDepth(90)).toBe(95);
    for (let offset = 0; offset < 3; offset++) expect(AdaptiveDaily.mode(addDays(monday, offset), true)).toBe('typeName');
    const round = AdaptiveDaily.build(flagDirectory.flags, AdaptiveDaily.hardDepth(15), monday, loadPack, true);
    expect(round.config.isHard).toBe(true);
    expect(round.config.mode).toBe('typeName');
  });

  test('same day and depth, same flags; another day, other flags', () => {
    const first = build(15).regions.slice(0, 10).map((r) => r.id);
    expect(first).toHaveLength(10);
    expect(new Set(first).size).toBe(10);
    expect(build(15, at(2026, 10, 19, 20)).regions.slice(0, 10).map((r) => r.id)).toEqual(first);
    expect(build(15, at(2026, 10, 20)).regions.slice(0, 10).map((r) => r.id)).not.toEqual(first);
  });

  test('deeper levels ask nichier flags, from many packs', () => {
    const average = (depth: number) => {
      const { asked } = AdaptiveDaily.pick(flagDirectory.flags, depth, monday);
      expect(asked).toHaveLength(10);
      const perPack = new Map<string, number>();
      asked.forEach((f) => perPack.set(f.p, (perPack.get(f.p) ?? 0) + 1));
      expect(Math.max(...perPack.values())).toBeLessThanOrEqual(2);
      return asked.reduce((sum, f) => sum + f.s, 0) / asked.length;
    };
    expect(average(70)).toBeGreaterThan(average(15) + 30);
  });

  test('every flag remembers its real pack', () => {
    const round = build(40);
    for (const region of round.regions) {
      expect(region.id).toBe(`${region.sourcePackID}~${region.sourceRegionID}`);
      expect(loadPack(region.sourcePackID!)!.regions.some((r) => r.id === region.sourceRegionID)).toBe(true);
    }
    expect(round.packIDs.length).toBeGreaterThanOrEqual(5);
  });

  test('modes rotate', () => {
    const modes = [0, 1, 2].map((offset) => AdaptiveDaily.mode(addDays(monday, offset)));
    expect(new Set(modes)).toEqual(new Set(AdaptiveDaily.modes));
  });

  test('a session asks exactly the chosen flags, in order, without retries', () => {
    const round = build(30);
    let state = createQuiz(round.pack, round.regions, round.config, {});
    expect(state.questions.map((q) => q.answer.id)).toEqual(round.config.fixedRegionIDs);
    [state] = giveUp(state);
    state = advance(state);
    expect(state.questions).toHaveLength(10);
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

test('the daily challenge never uses the map mode', () => {
  expect(AdaptiveDaily.modes).not.toContain('findOnMap');
  for (let day = 0; day < 30; day++) expect(AdaptiveDaily.mode(new Date(2026, 0, 1 + day))).not.toBe('findOnMap');
});
