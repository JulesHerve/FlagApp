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
  /** Different flags caught in the Flag Locker. */
  flagsCaught: number;
  /** Legendary (Ultra Niche) flags caught. */
  legendaryCaught: number;
  /** Packs with every flag caught. */
  packsCaught: number;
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
  flagsCaught: 0,
  legendaryCaught: 0,
  packsCaught: 0,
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
  { id: 'favourites-10', title: 'Collector', detail: 'Save 10 favourite flags', icon: 'starFilled', goal: 10, value: (s) => s.favourites },
  { id: 'study-10', title: 'Bookworm', detail: 'Finish 10 flashcard sessions', icon: 'cards', goal: 10, value: (s) => s.studySessions },
  { id: 'niche-2', title: 'Off the Beaten Track', detail: 'Know 10 Off the Beaten Track flags', icon: NICHE_INFO[NicheLevel.OffTheBeatenTrack].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.OffTheBeatenTrack) },
  { id: 'niche-3', title: 'Niche Explorer', detail: 'Know 10 Niche flags', icon: NICHE_INFO[NicheLevel.Niche].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.Niche) },
  { id: 'niche-4', title: 'Deep Diver', detail: 'Know 10 Very Niche flags', icon: NICHE_INFO[NicheLevel.VeryNiche].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.VeryNiche) },
  { id: 'niche-5', title: 'Ultra Nicher', detail: 'Know 10 Ultra Niche flags', icon: NICHE_INFO[NicheLevel.UltraNiche].icon, goal: NICHE_THRESHOLD, value: known(NicheLevel.UltraNiche) },
  { id: 'deep-cut', title: 'Deep Cut', detail: 'Know one of the 100 most niche flags in the app', icon: 'diamond', goal: 1, value: (s) => s.deepCuts },
  { id: 'catch-1', title: 'Gotcha!', detail: 'Catch your first flag in the wild', icon: 'camera', goal: 1, value: (s) => s.flagsCaught },
  { id: 'catch-25', title: 'Flag Hunter', detail: 'Catch 25 different flags', icon: 'camera', goal: 25, value: (s) => s.flagsCaught },
  { id: 'catch-100', title: 'Flag Master', detail: 'Catch 100 different flags', icon: 'trophy', goal: 100, value: (s) => s.flagsCaught },
  { id: 'catch-legendary', title: 'Legendary Find', detail: 'Catch a Legendary (Ultra Niche) flag', icon: 'sparkles', goal: 1, value: (s) => s.legendaryCaught },
  { id: 'catch-pack', title: 'Gotta Catch ’Em All', detail: 'Catch every flag in a pack', icon: 'locker', goal: 1, value: (s) => s.packsCaught },
  { id: 'niche-50', title: 'Hipster', detail: 'Know 50 Ultra Niche flags', icon: 'glasses', goal: 50, value: known(NicheLevel.UltraNiche) },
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
  /** From the Flag Locker. */
  locker?: { flagsCaught: number; legendaryCaught: number; packsCaught: number };
  now?: Date;
}): AchievementStats {
  const stats = emptyStats();
  const familiarByPack: Record<string, number> = {};
  const knownKeys: string[] = [];
  for (const record of input.reviews) {
    const mastery = masteryOf(record);
    if (mastery !== Mastery.New) stats.flagsStudied += 1;
    if (mastery === Mastery.Mastered) stats.flagsMastered += 1;
    if (mastery >= Mastery.Familiar) {
      familiarByPack[record.packID] = (familiarByPack[record.packID] ?? 0) + 1;
      knownKeys.push(`${record.packID}/${record.regionID}`);
    }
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
  stats.packsPlayed = new Set(input.results.map((r) => r.packID)).size;
  stats.studySessions = input.results.length - quizzes.length;
  stats.longestStreak = streakSummary(input.results.map((r) => r.date), input.now).longest;
  stats.favourites = input.favourites;
  if (input.locker) Object.assign(stats, input.locker);
  return stats;
}
