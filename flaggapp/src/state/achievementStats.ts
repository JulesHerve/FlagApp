import { useMemo } from 'react';

import { nicheIndex, packSizes } from '@/data/catalog';
import { shelfStats } from '@/data/directory';
import { computeStats, type AchievementStats } from '@/lib/achievements';

import { useNow } from './hooks';
import { useAppStore } from './store';

/** Your achievement stats, from everything you've played, studied and favourited. */
export function useAchievementStats(): AchievementStats {
  const now = useNow();
  const reviews = useAppStore((s) => s.reviews);
  const results = useAppStore((s) => s.results);
  const favourites = useAppStore((s) => s.favourites);
  return useMemo(
    () => computeStats({
      reviews: Object.values(reviews), results, favourites: Object.keys(favourites).length, packSizes, niche: nicheIndex,
      shelf: shelfStats(favourites), now,
    }),
    [reviews, results, favourites, now],
  );
}
