import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { entryLevel, packSizes } from '@/data/catalog';
import type { CatalogEntry } from '@/data/types';
import type { NicheLevel } from '@/lib/niche';
import { Mastery, masteryOf, type ReviewState } from '@/lib/srs';
import { isLevelUnlocked } from '@/services/purchases';

import { statesForPack, useAppStore } from './store';

export function useIsLevelUnlocked(level: NicheLevel): boolean {
  const owned = useAppStore((s) => s.ownedProducts);
  return isLevelUnlocked(level, owned);
}

export function useIsLocked(entry: CatalogEntry | undefined): boolean {
  const owned = useAppStore((s) => s.ownedProducts);
  return entry != null && !isLevelUnlocked(entryLevel(entry), owned);
}

/** Fraction of each pack's regions that are at least "familiar". */
export function usePackProgress(): Record<string, number> {
  const reviews = useAppStore((s) => s.reviews);
  return useMemo(() => {
    const familiar: Record<string, number> = {};
    for (const record of Object.values(reviews)) {
      if (masteryOf(record) >= Mastery.Familiar) familiar[record.packID] = (familiar[record.packID] ?? 0) + 1;
    }
    return Object.fromEntries(Object.entries(packSizes).map(([id, size]) => [id, size > 0 ? (familiar[id] ?? 0) / size : 0]));
  }, [reviews]);
}

/** Review state of each region in a pack, keyed by region ID. */
export function usePackStates(packID: string): Record<string, ReviewState> {
  const reviews = useAppStore((s) => s.reviews);
  return useMemo(() => statesForPack(reviews, packID), [reviews, packID]);
}

export function usePackMastery(packID: string): Record<string, Mastery> {
  const states = usePackStates(packID);
  return useMemo(() => Object.fromEntries(Object.entries(states).map(([id, state]) => [id, masteryOf(state)])), [states]);
}

/** Region IDs starred in a pack. */
export function useFavouriteIDs(packID: string): Set<string> {
  const favourites = useAppStore((s) => s.favourites);
  return useMemo(
    () => new Set(Object.values(favourites).filter((f) => f.packID === packID).map((f) => f.regionID)),
    [favourites, packID],
  );
}

/**
 * The current time, refreshed when the app comes back to the foreground, so screens that
 * depend on "today" stay pure while rendering.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => subscription.remove();
  }, []);
  return now;
}
