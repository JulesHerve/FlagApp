import { streakSummary } from './daily';
import { makeNicheProfile, NICHE_INFO, NICHE_THRESHOLD, NicheIndex, NicheLevel } from './niche';
import { STUDY_MODE, type QuizResult, type ReviewRecord } from './records';
import { Mastery, masteryOf } from './srs';

/** Everything achievements are measured against. */
export interface AchievementStats {
  flagsStudied: number;
  flagsMastered: number;
  quizzesPlayed: number;
  perfectRounds: number;
  dailyChallenges: number;
  longestStreak: number;
  bestSprint: number;
  favourites: number;
  packsPlayed: number;
  packsCompleted: number;
  bestTypingStreak: number;
  bestMapStreak: number;
  studySessions: number;
  /** Known (familiar or mastered) flags at each nicheness level. */
  knownByLevel: Partial<Record<NicheLevel, number>>;
  /** Known flags among the most niche in the app. */
  deepCuts: number;
  /** Different flags on the shelf. */
  shelfCount: number;
  /** Singular flags on the shelf. */
  singularOnShelf: number;
  /** Packs with every flag on the shelf. */
  packsOnShelf: number;
}

export const emptyStats = (): AchievementStats => ({
  flagsStudied: 0,
  flagsMastered: 0,
  quizzesPlayed: 0,
  perfectRounds: 0,
  dailyChallenges: 0,
  longestStreak: 0,
  bestSprint: 0,
  favourites: 0,
  packsPlayed: 0,
  packsCompleted: 0,
  bestTypingStreak: 0,
  bestMapStreak: 0,
  studySessions: 0,
  knownByLevel: {},
  deepCuts: 0,
  shelfCount: 0,
  singularOnShelf: 0,
  packsOnShelf: 0,
});

export interface Achievement {
  id: string;
  title: string;
  detail: string;
  /** An icon name; see components/Icon. */
  icon: string;
  goal: number;
  value: (stats: AchievementStats) => number;
}

const known = (level: NicheLevel) => (stats: AchievementStats) => stats.knownByLevel[level] ?? 0;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-quiz', title: 'First Flag', detail: 'Finish your first quiz', icon: 'checkeredFlag', goal: 1, value: (s) => s.quizzesPlayed },
  { id: 'perfect-round', title: 'Flawless', detail: 'Finish a round of 10 or more without a mistake', icon: 'seal', goal: 1, value: (s) => s.perfectRounds },
  { id: 'perfect-10', title: 'Perfectionist', detail: 'Finish 10 flawless rounds', icon: 'seal', goal: 10, value: (s) => s.perfectRounds },
  { id: 'streak-3', title: 'Warming Up', detail: 'Practise 3 days in a row', icon: 'flame', goal: 3, value: (s) => s.longestStreak },
  { id: 'streak-7', title: 'On Fire', detail: 'Practise 7 days in a row', icon: 'flame', goal: 7, value: (s) => s.longestStreak },
  { id: 'streak-30', title: 'Unstoppable', detail: 'Practise 30 days in a row', icon: 'flame', goal: 30, value: (s) => s.longestStreak },
  { id: 'streak-100', title: 'Legend', detail: 'Practise 100 days in a row', icon: 'crown', goal: 100, value: (s) => s.longestStreak },
  { id: 'daily-1', title: 'Daily Dose', detail: 'Finish a daily challenge', icon: 'calendar', goal: 1, value: (s) => s.dailyChallenges },
  { id: 'daily-30', title: 'Regular', detail: 'Finish 30 daily challenges', icon: 'calendar', goal: 30, value: (s) => s.dailyChallenges },
  { id: 'studied-50', title: 'Explorer', detail: 'Study 50 different flags', icon: 'binoculars', goal: 50, value: (s) => s.flagsStudied },
  { id: 'studied-500', title: 'Globetrotter', detail: 'Study 500 different flags', icon: 'globe', goal: 500, value: (s) => s.flagsStudied },
  { id: 'studied-2000', title: 'Vexillologist', detail: 'Study 2,000 different flags', icon: 'books', goal: 2000, value: (s) => s.flagsStudied },
  { id: 'mastered-25', title: 'Sharp Eye', detail: 'Master 25 flags', icon: 'eye', goal: 25, value: (s) => s.flagsMastered },
  { id: 'mastered-195', title: 'World Class', detail: 'Master 195 flags', icon: 'star', goal: 195, value: (s) => s.flagsMastered },
  { id: 'mastered-1000', title: 'Flag Sage', detail: 'Master 1,000 flags', icon: 'sparkles', goal: 1000, value: (s) => s.flagsMastered },
  { id: 'pack-complete', title: 'Pack Complete', detail: 'Know every flag in a pack', icon: 'stack', goal: 1, value: (s) => s.packsCompleted },
  { id: 'packs-complete-10', title: 'Completionist', detail: 'Know every flag in 10 packs', icon: 'stack', goal: 10, value: (s) => s.packsCompleted },
  { id: 'packs-10', title: 'Wanderer', detail: 'Play 10 different packs', icon: 'map', goal: 10, value: (s) => s.packsPlayed },
  { id: 'sprint-20', title: 'Speed Demon', detail: 'Get 20 right in one 60-second sprint', icon: 'bolt', goal: 20, value: (s) => s.bestSprint },
  { id: 'typing-10', title: 'Speller', detail: 'Type 10 names right in a row', icon: 'keyboard', goal: 10, value: (s) => s.bestTypingStreak },
  { id: 'map-10', title: 'Cartographer', detail: 'Find 10 flags on the map in a row', icon: 'pin', goal: 10, value: (s) => s.bestMapStreak },
  { id: 'favourites-10', title: 'Collector', detail: 'Add 10 flags to your favourites', icon: 'shelf', goal: 10, value: (s) => s.shelfCount },
  { id: 'study-10', title: 'Bookworm', detail: 'Finish 10 flashcard sessions', icon: 'cards', goal: 10, value: (s) => s.studySessions },
  { id: 'niche-2', title: 'Off the Map', detail: 'Know 10 Regional flags', icon: NICHE_INFO[NicheLevel.OffTheBeatenTrack].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.OffTheBeatenTrack) },
  { id: 'niche-3', title: 'Niche Explorer', detail: 'Know 10 Niche flags', icon: NICHE_INFO[NicheLevel.Niche].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.Niche) },
  { id: 'niche-4', title: 'Deep Diver', detail: 'Know 10 Deep cut flags', icon: NICHE_INFO[NicheLevel.VeryNiche].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.VeryNiche) },
  { id: 'niche-5', title: 'Singular Mind', detail: 'Know 10 Singular flags', icon: NICHE_INFO[NicheLevel.UltraNiche].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.UltraNiche) },
  { id: 'deep-cut', title: 'Rarest of the Rare', detail: 'Know one of the 100 most niche flags in the app', icon: 'diamond', goal: 1, value: (s) => s.deepCuts },
  { id: 'shelf-1', title: 'First Find', detail: 'Add your first favourite flag', icon: 'plus', goal: 1, value: (s) => s.shelfCount },
  { id: 'shelf-100', title: 'Flag Hoarder', detail: 'Add 100 flags to your favourites', icon: 'trophy', goal: 100, value: (s) => s.shelfCount },
  { id: 'shelf-singular', title: 'Singular Find', detail: 'Add a Singular flag to your favourites', icon: 'sparkles', goal: 1, value: (s) => s.singularOnShelf },
  { id: 'shelf-pack', title: 'Gotta Flag ’Em All', detail: 'Add every flag in a pack to your favourites', icon: 'shelf', goal: 1, value: (s) => s.packsOnShelf },
  { id: 'niche-50', title: 'Hipster', detail: 'Know 50 Singular flags', icon: 'glasses', goal: 50, value: known(NicheLevel.UltraNiche) },
];

export const isEarned = (achievement: Achievement, stats: AchievementStats) => achievement.value(stats) >= achievement.goal;

export const achievementProgress = (achievement: Achievement, stats: AchievementStats) =>
  Math.min(1, achievement.value(stats) / achievement.goal);

export function newlyEarned(stats: AchievementStats, alreadyUnlocked: ReadonlySet<string>): Achievement[] {
  return ACHIEVEMENTS.filter((achievement) => !alreadyUnlocked.has(achievement.id) && isEarned(achievement, stats));
}

/** Stats from stored progress. `packSizes` maps pack ID to its number of regions. */
export function computeStats(input: {
  reviews: readonly ReviewRecord[];
  results: readonly QuizResult[];
  favourites: number;
  packSizes: Readonly<Record<string, number>>;
  niche?: NicheIndex;
  /** From the Shelf. */
  shelf?: { shelfCount: number; singularOnShelf: number; packsOnShelf: number };
  now?: Date;
  /** One key per flag across packs, so a flag in two packs counts once. */
  identity?: (packID: string, regionID: string) => string;
}): AchievementStats {
  const stats = emptyStats();
  const familiarByPack: Record<string, number> = {};
  const knownKeys: string[] = [];
  const counted = new Set<string>();
  for (const record of input.reviews) {
    const mastery = masteryOf(record);
    if (mastery >= Mastery.Familiar) familiarByPack[record.packID] = (familiarByPack[record.packID] ?? 0) + 1;
    const flag = input.identity?.(record.packID, record.regionID) ?? `${record.packID}/${record.regionID}`;
    if (counted.has(flag)) continue;
    counted.add(flag);
    if (mastery !== Mastery.New) stats.flagsStudied += 1;
    if (mastery === Mastery.Mastered) stats.flagsMastered += 1;
    if (mastery >= Mastery.Familiar) knownKeys.push(`${record.packID}/${record.regionID}`);
  }
  stats.packsCompleted = Object.entries(familiarByPack).filter(([packID, count]) => {
    const size = input.packSizes[packID];
    return size != null && size > 0 && count >= size;
  }).length;
  const profile = makeNicheProfile(knownKeys, input.niche ?? NicheIndex.empty);
  stats.knownByLevel = profile.known;
  stats.deepCuts = profile.deepCuts;

  const quizzes = input.results.filter((result) => result.mode !== STUDY_MODE);
  const best = (values: number[]) => values.reduce((a, b) => Math.max(a, b), 0);
  stats.quizzesPlayed = quizzes.length;
  stats.perfectRounds = quizzes.filter((r) => !r.isSprint && r.total >= 10 && r.correct === r.total).length;
  stats.dailyChallenges = quizzes.filter((r) => r.isDaily).length;
  stats.bestSprint = best(quizzes.filter((r) => r.isSprint).map((r) => r.correct));
  stats.bestTypingStreak = best(quizzes.filter((r) => r.mode === 'typeName').map((r) => r.bestStreak));
  stats.bestMapStreak = best(quizzes.filter((r) => r.mode === 'findOnMap').map((r) => r.bestStreak));
  stats.packsPlayed = new Set(input.results.filter((r) => r.packID !== 'daily').map((r) => r.packID)).size;
  stats.studySessions = input.results.length - quizzes.length;
  stats.longestStreak = streakSummary(input.results.map((r) => r.date), input.now).longest;
  stats.favourites = input.favourites;
  if (input.shelf) Object.assign(stats, input.shelf);
  return stats;
}

/** The groups on the Achievements page, each with its own colour. */
export interface AchievementGroup {
  id: string;
  title: string;
  /** Pennant colour when earned. */
  color: string;
  /** A lighter tint, for the part-filled pennants of achievements in progress. */
  tint: string;
  ids: string[];
}

export const ACHIEVEMENT_GROUPS: AchievementGroup[] = [
  { id: 'quiz', title: 'Quiz skills', color: '#615D59', tint: '#D6D2CC', ids: ['first-quiz', 'perfect-round', 'perfect-10', 'sprint-20', 'typing-10', 'map-10'] },
  { id: 'streaks', title: 'Streaks & daily', color: '#FFD21E', tint: '#FFEC9E', ids: ['streak-3', 'streak-7', 'streak-30', 'streak-100', 'daily-1', 'daily-30'] },
  { id: 'learning', title: 'Learning', color: '#141312', tint: '#D6D2CC', ids: ['studied-50', 'studied-500', 'studied-2000', 'mastered-25', 'mastered-195', 'mastered-1000', 'study-10'] },
  { id: 'packs', title: 'Packs', color: '#615D59', tint: '#D6D2CC', ids: ['pack-complete', 'packs-complete-10', 'packs-10'] },
  { id: 'niche', title: 'Niche', color: '#FFD21E', tint: '#FFEC9E', ids: ['niche-2', 'niche-3', 'niche-4', 'niche-5', 'niche-50', 'deep-cut'] },
  { id: 'shelf', title: 'Favourites', color: '#141312', tint: '#D6D2CC', ids: ['shelf-1', 'favourites-10', 'shelf-100', 'shelf-singular', 'shelf-pack'] },
];

/** The group an achievement belongs to. */
export const groupOf = (id: string): AchievementGroup =>
  ACHIEVEMENT_GROUPS.find((group) => group.ids.includes(id)) ?? ACHIEVEMENT_GROUPS[0];

/** The next unearned achievement in the same group, for "Next up: On Fire". */
export function nextInGroup(id: string, earned: ReadonlySet<string>): Achievement | undefined {
  const group = groupOf(id);
  const after = group.ids.slice(group.ids.indexOf(id) + 1).concat(group.ids.slice(0, group.ids.indexOf(id)));
  const nextID = after.find((other) => !earned.has(other));
  return ACHIEVEMENTS.find((achievement) => achievement.id === nextID);
}
