import type { GameMode } from './quiz';
import type { ReviewState } from './srs';

/** Spaced-repetition state for one region of one pack. */
export interface ReviewRecord extends ReviewState {
  packID: string;
  regionID: string;
  correct: number;
  incorrect: number;
  /**
   * ms since 1970 when the flag first became Familiar (right twice in a row): the moment it
   * counts as learned for the weekly leaderboard. Flags learned before 1.2 have none.
   */
  learnedAt?: number;
}

/** A flag the user has starred. */
export interface FavouriteRecord {
  packID: string;
  regionID: string;
  /** ms since 1970 */
  createdAt: number;
}

/** "study" marks a flashcard session. */
export const STUDY_MODE = 'study';

/** One finished quiz or study session, for history, streaks and achievements. */
export interface QuizResult {
  /** Stable ID, also the document ID when syncing. */
  syncID: string;
  packID: string;
  mode: GameMode | typeof STUDY_MODE;
  correct: number;
  total: number;
  bestStreak: number;
  /** ms since 1970 */
  date: number;
  isDaily: boolean;
  /** A Hard daily challenge (doesn't move your daily depth). */
  isHard?: boolean;
  isSprint: boolean;
}

export function makeSyncID(): string {
  const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${'89ab'[Math.floor(Math.random() * 4)]}${hex(3)}-${hex(12)}`.toUpperCase();
}
