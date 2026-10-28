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

/** Hands a quiz or study session to its screen (too big to pass as route parameters). */
export const useLaunch = create<{ quiz: QuizLaunch | null; study: StudyLaunch | null }>(() => ({ quiz: null, study: null }));
