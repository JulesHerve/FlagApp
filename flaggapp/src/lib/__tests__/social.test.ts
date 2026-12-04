import { ACHIEVEMENTS } from '../achievements';
import type { ReviewRecord } from '../records';
import {
  BADGE_RARITY, CODE_ALPHABET, duelWinner, earnsStamp, formatCode, isApprovedLeagueName, isApprovedName, LEAGUE_SUFFIXES,
  makeCode, masteryCounts, NAME_ADJECTIVES, NAME_NOUNS, normaliseCode, pairID, pickDuel, randomName, rarestBadges,
  weekID, weekNumber, weekStart, weeklyLearned,
} from '../social';
import { initialReviewState } from '../srs';
import { flagDirectory } from '@/data/directory';

// Node's fs, for reading firestore.rules (the app's TypeScript setup has no Node types).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (path: string, encoding: 'utf8') => string };
declare const __dirname: string;

const record = (packID: string, regionID: string, extra: Partial<ReviewRecord> = {}): ReviewRecord => ({
  packID, regionID, correct: 0, incorrect: 0, ...initialReviewState(0), ...extra,
});

describe('display names', () => {
  it('only takes words from the lists', () => {
    expect(isApprovedName('Crimson Pennant')).toBe(true);
    expect(isApprovedName('crimson pennant')).toBe(false);
    expect(isApprovedName('Crimson  Pennant')).toBe(false);
    expect(isApprovedName('Crimson Pennant Club')).toBe(false);
    expect(isApprovedName('Rude Word')).toBe(false);
    expect(isApprovedName(42)).toBe(false);
    for (let i = 0; i < 50; i++) expect(isApprovedName(randomName())).toBe(true);
  });

  it('names leagues with a suffix', () => {
    expect(isApprovedLeagueName('Crimson Pennant Club')).toBe(true);
    expect(isApprovedLeagueName('Crimson Pennant')).toBe(false);
    expect(isApprovedLeagueName('Crimson Pennant Gang')).toBe(false);
  });

  it('has no duplicates, and every name fits the 30-character limit', () => {
    expect(new Set(NAME_ADJECTIVES).size).toBe(NAME_ADJECTIVES.length);
    expect(new Set(NAME_NOUNS).size).toBe(NAME_NOUNS.length);
    const longest = Math.max(...NAME_ADJECTIVES.map((a) => a.length)) + 1 + Math.max(...NAME_NOUNS.map((n) => n.length));
    expect(longest).toBeLessThanOrEqual(30);
  });

  it('matches the lists in firestore.rules', () => {
    const rules = readFileSync(`${__dirname}/../../../../firestore.rules`, 'utf8');
    const list = (after: string) => {
      const start = rules.indexOf(after) + after.length;
      const block = rules.slice(rules.indexOf('[', start), rules.indexOf(']', start));
      return [...block.matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
    };
    expect(list('adjective in')).toEqual([...NAME_ADJECTIVES]);
    expect(list('noun in')).toEqual([...NAME_NOUNS]);
    expect(list("name.split(' ')[2] in")).toEqual([...LEAGUE_SUFFIXES]);
  });
});

describe('codes', () => {
  it('makes codes from the unambiguous alphabet', () => {
    const code = makeCode(8);
    expect(code).toHaveLength(8);
    expect([...code].every((c) => CODE_ALPHABET.includes(c))).toBe(true);
    expect(CODE_ALPHABET).not.toMatch(/[01IO]/);
  });

  it('reads what people type', () => {
    expect(normaliseCode('abcd-efgh', 8)).toBe('ABCDEFGH');
    expect(normaliseCode(' AB CD EF GH ', 8)).toBe('ABCDEFGH');
    expect(normaliseCode('ABCDEFG', 8)).toBeNull();
    expect(normaliseCode('ABCDEFG0', 8)).toBeNull();
    expect(formatCode('ABCDEFGH')).toBe('ABCD-EFGH');
  });

  it('gives a pair of friends one ID, whoever asked', () => {
    expect(pairID('b', 'a')).toBe(pairID('a', 'b'));
    expect(pairID('a', 'b')).toBe('a_b');
  });
});

describe('weekly leaderboard', () => {
  it('runs weeks Monday to Sunday in UTC', () => {
    const monday = new Date(Date.UTC(2026, 10, 30, 0, 0));
    const sunday = new Date(Date.UTC(2026, 11, 6, 23, 59));
    expect(weekNumber(monday)).toBe(weekNumber(sunday));
    expect(weekNumber(new Date(monday.getTime() - 1))).toBe(weekNumber(monday) - 1);
    expect(weekStart(weekNumber(sunday))).toBe(monday.getTime());
    expect(weekID(monday)).toBe(`w${weekNumber(monday)}`);
  });

  it('counts flags learned this week, each once', () => {
    const now = new Date(Date.UTC(2026, 11, 3));
    const start = weekStart(weekNumber(now));
    const reviews = [
      record('a', '1', { learnedAt: start + 1000 }),
      record('b', '1', { learnedAt: start + 2000 }),
      record('a', '2', { learnedAt: start - 1000 }),
      record('a', '3'),
    ];
    expect(weeklyLearned(reviews, now)).toBe(2);
    // a/1 and b/1 are the same flag in two packs.
    expect(weeklyLearned(reviews, now, (_p, r) => r)).toBe(1);
  });
});

describe('duels', () => {
  const free = flagDirectory.flags.filter((f) => f.s < 70);

  it('gives both players the same ten flags', () => {
    const a = pickDuel(free, 12345);
    const b = pickDuel(free, 12345);
    expect(a.asked.map((f) => f.a)).toEqual(b.asked.map((f) => f.a));
    expect(a.asked).toHaveLength(10);
    expect(new Set(a.asked.map((f) => f.n.toLowerCase())).size).toBe(10);
    expect(pickDuel(free, 999).asked.map((f) => f.a)).not.toEqual(a.asked.map((f) => f.a));
  });

  it('picks the winner by score, then time', () => {
    const members = ['me', 'you'];
    expect(duelWinner({ me: { correct: 8, total: 10, time: 50 } }, members)).toBeNull();
    expect(duelWinner({ me: { correct: 8, total: 10, time: 50 }, you: { correct: 9, total: 10, time: 90 } }, members)).toBe('you');
    expect(duelWinner({ me: { correct: 9, total: 10, time: 50 }, you: { correct: 9, total: 10, time: 90 } }, members)).toBe('me');
    expect(duelWinner({ me: { correct: 9, total: 10, time: 50 }, you: { correct: 9, total: 10, time: 50 } }, members)).toBeNull();
  });
});

describe('profile', () => {
  it('ranks every achievement by rarity', () => {
    expect([...BADGE_RARITY].sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort());
    expect(rarestBadges(['first-quiz', 'streak-100', 'streak-7'], 2)).toEqual(['streak-100', 'streak-7']);
  });

  it('counts each flag at its best mastery', () => {
    const reviews = [
      record('a', '1', { lastReviewed: 1, intervalDays: 1 }),
      record('b', '1', { lastReviewed: 1, intervalDays: 30, typed: true }),
      record('a', '2', { lastReviewed: 1, intervalDays: 5 }),
    ];
    expect(masteryCounts(reviews)).toEqual({ learning: 1, familiar: 1, mastered: 1 });
    expect(masteryCounts(reviews, (_p, r) => r)).toEqual({ learning: 0, familiar: 1, mastered: 1 });
  });

  it('stamps a pack at five known flags, or all of a small one', () => {
    expect(earnsStamp(4, 20)).toBe(false);
    expect(earnsStamp(5, 20)).toBe(true);
    expect(earnsStamp(3, 3)).toBe(true);
  });
});
