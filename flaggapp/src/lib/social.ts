import type { DirectoryFlag } from './directory';
import type { ReviewRecord } from './records';
import { isRude } from './rudeWords';
import { compareTuples, seededRandom, shuffled, type Random } from './random';
import { Mastery, masteryOf } from './srs';

/**
 * The pure parts of the Social tab: display names, friend and league codes, leaderboard weeks,
 * duel rounds and the friends-only profile. Firestore lives in services/social.ts.
 */

// MARK: - Display names

/**
 * Display names are two words from these lists ("Crimson Pennant"), 2,304 in all. A wheel
 * (lib/nameWheel.ts) picks yours, so nobody can put anything rude on the leaderboard.
 * firestore.rules has the same lists and refuses any other name; a test keeps the two in step.
 */
export const NAME_ADJECTIVES = [
  'Arctic', 'Azure', 'Bold', 'Brave', 'Bright', 'Calm', 'Clever', 'Coastal', 'Cosmic', 'Crimson',
  'Daring', 'Eager', 'Eastern', 'Emerald', 'Gallant', 'Golden', 'Hardy', 'Jolly', 'Keen', 'Lucky',
  'Lunar', 'Merry', 'Mighty', 'Nimble', 'Noble', 'Northern', 'Plucky', 'Proud', 'Quick', 'Quiet',
  'Rapid', 'Royal', 'Scarlet', 'Sharp', 'Silver', 'Southern', 'Steady', 'Stellar', 'Sunny', 'Swift',
  'Tidal', 'Valiant', 'Vivid', 'Wandering', 'Western', 'Windy', 'Wise', 'Zesty',
] as const;

export const NAME_NOUNS = [
  'Atlas', 'Banner', 'Bear', 'Bend', 'Bicolour', 'Burgee', 'Canton', 'Cartographer', 'Chevron', 'Comet',
  'Compass', 'Crescent', 'Crest', 'Dragon', 'Eagle', 'Emblem', 'Ensign', 'Explorer', 'Falcon', 'Fox',
  'Gonfalon', 'Griffin', 'Guidon', 'Harbour', 'Herald', 'Heron', 'Jack', 'Lighthouse', 'Lion', 'Navigator',
  'Oriflamme', 'Pall', 'Pennant', 'Pennon', 'Saltire', 'Shield', 'Stag', 'Standard', 'Star', 'Streamer',
  'Summit', 'Sun', 'Swan', 'Tricolour', 'Vexillum', 'Voyager', 'Wolf', 'Wyvern',
] as const;

export type NameAdjective = (typeof NAME_ADJECTIVES)[number];
export type NameNoun = (typeof NAME_NOUNS)[number];

export const makeName = (adjective: string, noun: string) => `${adjective} ${noun}`;

/** "Crimson Pennant" → ["Crimson", "Pennant"], or null for anything not from the lists. */
export function splitName(name: string): [NameAdjective, NameNoun] | null {
  const parts = name.split(' ');
  if (parts.length !== 2) return null;
  const [adjective, noun] = parts;
  if (!(NAME_ADJECTIVES as readonly string[]).includes(adjective) || !(NAME_NOUNS as readonly string[]).includes(noun)) return null;
  return [adjective as NameAdjective, noun as NameNoun];
}

export const isApprovedName = (name: unknown): name is string => typeof name === 'string' && splitName(name) != null;

export function randomName(random: Random = Math.random): string {
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  return makeName(pick(NAME_ADJECTIVES), pick(NAME_NOUNS));
}

// MARK: - League names

/** The founder types a league's name. firestore.rules has the same limits. */
export const LEAGUE_NAME_MIN = 2;
export const LEAGUE_NAME_MAX = 30;

/** What's typed, as it's saved: no spaces at the ends, and one at a time in between. */
export const tidyLeagueName = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Whether a tidied name can be used, and if not, why. */
export function checkLeagueName(name: string): 'ok' | 'length' | 'rude' {
  if (name.length < LEAGUE_NAME_MIN || name.length > LEAGUE_NAME_MAX) return 'length';
  return isRude(name) ? 'rude' : 'ok';
}

// MARK: - Codes

/** No 0/O or 1/I, so a code read aloud or off a screen can't be mistyped. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const FRIEND_CODE_LENGTH = 8;
export const LEAGUE_CODE_LENGTH = 6;

export function makeCode(length: number, random: Random = Math.random): string {
  let code = '';
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return code;
}

/** What someone typed, as a stored code: upper case, without spaces or dashes; null if it can't be one. */
export function normaliseCode(input: string, length: number): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== length) return null;
  return [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : null;
}

/** "ABCDEFGH" → "ABCD-EFGH", easier to read out. */
export const formatCode = (code: string) => (code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

// MARK: - Friends

/** One ID per pair of people, whoever asked: the two uids in order. */
export const pairID = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);

// MARK: - Weekly leaderboard

const DAY_MS = 86_400_000;
/** Most flags anyone could learn in a week, for firestore.rules' sanity check. */
export const MAX_WEEKLY_SCORE = 5000;

/**
 * Leaderboard weeks run Monday to Sunday in UTC, so everyone is on the same week. Week 0
 * started on Monday 29 December 1969 (1 January 1970 was a Thursday).
 */
export const weekNumber = (date: Date) => Math.floor((Math.floor(date.getTime() / DAY_MS) + 3) / 7);
export const weekID = (date: Date) => `w${weekNumber(date)}`;
export const weekStart = (week: number) => (week * 7 - 3) * DAY_MS;

/** When this week's leaderboard ends, for "Resets in 3 days". */
export function weekEndsIn(date: Date): { days: number; hours: number } {
  const left = weekStart(weekNumber(date) + 1) - date.getTime();
  return { days: Math.floor(left / DAY_MS), hours: Math.floor((left % DAY_MS) / 3_600_000) };
}

/** Flags learned this week: each flag once, whichever packs it's in. */
export function weeklyLearned(
  reviews: readonly ReviewRecord[],
  date: Date,
  identity: (packID: string, regionID: string) => string = (p, r) => `${p}/${r}`,
): number {
  const start = weekStart(weekNumber(date));
  const flags = new Set<string>();
  for (const record of reviews) {
    if (record.learnedAt != null && record.learnedAt >= start && record.learnedAt <= date.getTime()) {
      flags.add(identity(record.packID, record.regionID));
    }
  }
  return flags.size;
}

// MARK: - Duels

export const DUEL_LENGTH = 10;

/** The kinds of flag asked in duels: ones a friend has a fair chance of knowing. */
export const DUEL_NICHES = ['countries', 'islands', 'micronations', 'pirates', 'antarctic'];

/**
 * A duel's ten flags, the same for both players: picked from `flags` (those of
 * the packs in `DUEL_NICHES`) by the duel's seed. Four well known, four less so and two harder ones,
 * one name each and at most two from a pack.
 */
export function pickDuel(flags: readonly DirectoryFlag[], seed: number): { asked: DirectoryFlag[]; pool: DirectoryFlag[] } {
  const random = seededRandom(BigInt(Math.abs(Math.floor(seed))) + 0x9e3779b97f4a7c15n);
  const names = new Set<string>();
  const sorted = [...flags].sort((a, b) => compareTuples([a.s, a.a], [b.s, b.a])).filter((flag) => {
    const name = (flag.e ?? flag.n).toLowerCase();
    if (names.has(name)) return false;
    names.add(name);
    return true;
  });
  const asked: DirectoryFlag[] = [];
  const perPack = new Map<string, number>();
  const plan: [number, number, number][] = [[0, 20, 4], [20, 40, 4], [40, 65, 2]];
  for (const [low, high, count] of plan) {
    let left = count;
    for (let widen = 0; left > 0 && widen <= 60; widen += 10) {
      for (const flag of shuffled(sorted.filter((f) => f.s >= low - widen && f.s < high + widen), random)) {
        if (left === 0) break;
        if (asked.includes(flag) || (perPack.get(flag.p) ?? 0) >= 2) continue;
        asked.push(flag);
        perPack.set(flag.p, (perPack.get(flag.p) ?? 0) + 1);
        left -= 1;
      }
    }
  }
  const pool = shuffled(sorted.filter((f) => !asked.includes(f) && f.s < 70), random).slice(0, 30);
  return { asked: shuffled(asked, random), pool };
}

export interface DuelScore {
  correct: number;
  total: number;
  /** How long the round took, in ms: the tie-break. */
  time: number;
}

/** Who won: more right answers, then the faster round. Null until both have played, or a dead heat. */
export function duelWinner(scores: Record<string, DuelScore>, members: readonly string[]): string | null {
  const [a, b] = members.map((uid) => scores[uid]);
  if (!a || !b) return null;
  if (a.correct !== b.correct) return a.correct > b.correct ? members[0] : members[1];
  if (a.time !== b.time) return a.time < b.time ? members[0] : members[1];
  return null;
}

// MARK: - Profile

export interface MasteryCounts {
  learning: number;
  familiar: number;
  mastered: number;
}

/** Each flag once, at its best mastery in any pack. */
export function masteryCounts(
  reviews: readonly ReviewRecord[],
  identity: (packID: string, regionID: string) => string = (p, r) => `${p}/${r}`,
): MasteryCounts {
  const best = new Map<string, Mastery>();
  for (const record of reviews) {
    const key = identity(record.packID, record.regionID);
    best.set(key, Math.max(best.get(key) ?? Mastery.New, masteryOf(record)));
  }
  const counts: MasteryCounts = { learning: 0, familiar: 0, mastered: 0 };
  for (const mastery of best.values()) {
    if (mastery === Mastery.Learning) counts.learning += 1;
    else if (mastery === Mastery.Familiar) counts.familiar += 1;
    else if (mastery === Mastery.Mastered) counts.mastered += 1;
  }
  return counts;
}

/** Achievements, hardest to earn first: the order "rarest badges" are shown in. */
export const BADGE_RARITY = [
  'niche-50', 'mastered-1000', 'streak-100', 'studied-2000', 'packs-complete-10', 'deep-cut', 'niche-5',
  'shelf-pack', 'streak-30', 'daily-30', 'mastered-195', 'shelf-100', 'perfect-10', 'niche-4',
  'shelf-singular', 'sprint-20', 'studied-500', 'map-10', 'typing-10', 'niche-3', 'streak-7',
  'pack-complete', 'packs-10', 'study-10', 'favourites-10', 'mastered-25', 'niche-2', 'perfect-round',
  'studied-50', 'streak-3', 'daily-1', 'shelf-1', 'first-quiz',
];

export function rarestBadges(earned: readonly string[], count = 3): string[] {
  const rank = (id: string) => {
    const index = BADGE_RARITY.indexOf(id);
    return index < 0 ? BADGE_RARITY.length : index;
  };
  return [...earned].sort((a, b) => rank(a) - rank(b)).slice(0, count);
}

/** A pack earns a stamp in the flag passport once you know five of its flags (or all of a smaller one). */
export const STAMP_THRESHOLD = 5;

export const earnsStamp = (known: number, packSize: number) => known >= Math.min(STAMP_THRESHOLD, Math.max(1, packSize));
