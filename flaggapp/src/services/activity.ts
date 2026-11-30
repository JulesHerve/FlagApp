import { create } from 'zustand';

import { nicheIndex, packSizes } from '@/data/catalog';
import { shelfStats } from '@/data/directory';
import { computeStats, newlyEarned, type Achievement } from '@/lib/achievements';
import { makeSyncID, type QuizResult } from '@/lib/records';
import type { ReviewGrade } from '@/lib/srs';
import { useAppStore } from '@/state/store';

import { rescheduleReminders } from './reminders';
import { pushAchievement, pushFavourite, pushReset, pushResult, pushReview } from './sync';

/** Achievements earned but not yet announced. */
export const useAnnouncements = create<{ pending: Achievement[] }>(() => ({ pending: [] }));

export const dismissAnnouncement = () => useAnnouncements.setState((s) => ({ pending: s.pending.slice(1) }));

/** `typed`: answered by typing the name, the only way a flag becomes Mastered. */
export function recordReview(packID: string, regionID: string, grade: ReviewGrade, typed = false): void {
  pushReview(useAppStore.getState().recordReview(packID, regionID, grade, Date.now(), typed));
}

/** Adds a flag to the shelf, or takes it off. (The shelf is stored as favourites.) */
export function toggleFavourite(packID: string, regionID: string): void {
  pushFavourite(packID, regionID, useAppStore.getState().toggleFavourite(packID, regionID));
  checkAchievements();
}

export function resetPackProgress(packID: string): void {
  useAppStore.getState().resetPack(packID);
  pushReset(packID);
}

/** Saves a finished quiz or study session, then syncs it, checks achievements and refreshes reminders. */
export function recordResult(result: Omit<QuizResult, 'syncID' | 'date'>): void {
  const saved: QuizResult = { ...result, syncID: makeSyncID(), date: Date.now() };
  useAppStore.getState().addResult(saved);
  pushResult(saved);
  checkAchievements();
  void rescheduleReminders().catch(() => {});
}

export function currentStats() {
  const { reviews, results, favourites } = useAppStore.getState();
  return computeStats({
    reviews: Object.values(reviews),
    results,
    favourites: Object.keys(favourites).length,
    packSizes,
    niche: nicheIndex,
    shelf: shelfStats(favourites),
  });
}

export function checkAchievements(): void {
  const { achievements, unlockAchievements } = useAppStore.getState();
  const earned = newlyEarned(currentStats(), new Set(Object.keys(achievements)));
  if (earned.length === 0) return;
  const now = Date.now();
  unlockAchievements(earned.map((achievement) => achievement.id), now);
  earned.forEach((achievement) => pushAchievement(achievement.id, now));
  useAnnouncements.setState((s) => ({ pending: [...s.pending, ...earned] }));
}
