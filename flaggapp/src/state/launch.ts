import { create } from 'zustand';

import type { Pack, Region } from '@/data/regions';
import type { QuizConfig } from '@/lib/quiz';

/** A configured quiz, ready to play. */
export interface QuizLaunch {
  pack: Pack;
  config: QuizConfig;
  regions: Region[];
}

/** A flashcard session for a pack. */
export interface StudyLaunch {
  pack: Pack;
  /** Regions to draw cards from (e.g. just favourites). */
  regions: Region[];
}

/**
 * Hands a quiz, study session or photo to its screen (too big to pass as route parameters:
 * a photo on the web is a data URI).
 */
export const useLaunch = create<{ quiz: QuizLaunch | null; study: StudyLaunch | null; photo: string | null }>(() => ({
  quiz: null,
  study: null,
  photo: null,
}));
