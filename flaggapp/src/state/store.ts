import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { getLocales } from 'expo-localization';

import { applyLanguage, resolveLanguage, type LanguageSetting } from '@/i18n';
import { regionKey } from '@/data/regions';
import type { BrowseMode } from '@/lib/browse';
import type { FavouriteRecord, QuizResult, ReviewRecord } from '@/lib/records';
import { initialReviewState, isCorrectGrade, Mastery, masteryOf, review, type ReviewGrade, type ReviewState } from '@/lib/srs';

export interface ReminderSettings {
  enabled: boolean;
  hour: number;
  minute: number;
}

/** Everything saved on the device. Synced to the account by services/sync when signed in. */
interface StoredState {
  /** Keyed "packID/regionID". */
  reviews: Record<string, ReviewRecord>;
  /** The Shelf: flags the player has collected, keyed "packID/regionID". (Stored and synced as "favourites".) */
  favourites: Record<string, FavouriteRecord>;
  results: QuizResult[];
  /** Achievement ID → unlocked at (ms). */
  achievements: Record<string, number>;
  browseMode: BrowseMode;
  reminder: ReminderSettings;
  /** Per account: the favourites seen at the last sync, for the three-way merge. */
  favouritesBase: Record<string, string[]>;
  /** The niches picked on first launch (see lib/niches); null until the player has chosen or skipped. */
  niches: string[] | null;
  /** Light, dark, or follow the system. */
  appearance: 'system' | 'light' | 'dark';
  /** Someone is signed in on this device: lets the app open before Firebase has checked with its server. */
  signedIn: boolean;
  /** One of the app's languages, or whichever the phone is set to. */
  language: LanguageSetting;
}

interface Actions {
  recordReview(packID: string, regionID: string, grade: ReviewGrade, now?: number, typed?: boolean): ReviewRecord;
  /** Returns whether the flag is now a favourite. */
  toggleFavourite(packID: string, regionID: string, now?: number): boolean;
  resetPack(packID: string): void;
  addResult(result: QuizResult): void;
  unlockAchievements(ids: string[], now?: number): void;
  setBrowseMode(mode: BrowseMode): void;
  setReminder(settings: Partial<ReminderSettings>): void;
  setNiches(ids: string[]): void;
  setAppearance(appearance: 'system' | 'light' | 'dark'): void;
  setLanguage(language: LanguageSetting): void;
  /** Bulk updates from a sync. */
  merge(changes: Partial<Pick<StoredState, 'reviews' | 'favourites' | 'results' | 'achievements' | 'favouritesBase'>>): void;
}

export type AppState = StoredState & Actions & { hasHydrated: boolean };

export const DEFAULT_REMINDER_HOUR = 19;

function putInLanguage(setting: LanguageSetting): void {
  applyLanguage(resolveLanguage(setting, getLocales().map((found) => found.languageTag)));
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      reviews: {},
      favourites: {},
      results: [],
      achievements: {},
      browseMode: 'category',
      reminder: { enabled: false, hour: DEFAULT_REMINDER_HOUR, minute: 0 },
      favouritesBase: {},
      niches: null,
      appearance: 'system',
      signedIn: false,
      language: 'system',
      hasHydrated: false,

      recordReview(packID, regionID, grade, now = Date.now(), typed = false) {
        const key = regionKey(packID, regionID);
        const existing = get().reviews[key] ?? { packID, regionID, correct: 0, incorrect: 0, ...initialReviewState(now) };
        const state = review(existing, grade, now, typed);
        const record: ReviewRecord = {
          ...existing,
          ...state,
          correct: existing.correct + (isCorrectGrade(grade) ? 1 : 0),
          incorrect: existing.incorrect + (isCorrectGrade(grade) ? 0 : 1),
        };
        if (record.learnedAt == null && masteryOf(record) >= Mastery.Familiar) record.learnedAt = now;
        set((s) => ({ reviews: { ...s.reviews, [key]: record } }));
        return record;
      },

      toggleFavourite(packID, regionID, now = Date.now()) {
        const key = regionKey(packID, regionID);
        const favourites = { ...get().favourites };
        const isFavourite = !favourites[key];
        if (isFavourite) favourites[key] = { packID, regionID, createdAt: now };
        else delete favourites[key];
        set({ favourites });
        return isFavourite;
      },

      resetPack(packID) {
        set((s) => ({
          reviews: Object.fromEntries(Object.entries(s.reviews).filter(([, record]) => record.packID !== packID)),
        }));
      },

      addResult(result) {
        set((s) => ({ results: [...s.results, result] }));
      },

      unlockAchievements(ids, now = Date.now()) {
        set((s) => ({ achievements: { ...s.achievements, ...Object.fromEntries(ids.map((id) => [id, now])) } }));
      },

      setBrowseMode(browseMode) {
        set({ browseMode });
      },

      setReminder(settings) {
        set((s) => ({ reminder: { ...s.reminder, ...settings } }));
      },

      setAppearance(appearance) {
        set({ appearance });
      },

      setLanguage(language) {
        set({ language });
        putInLanguage(language);
      },

      setNiches(niches) {
        set({ niches });
      },

      merge(changes) {
        set(changes);
      },
    }),
    {
      name: 'flagapp',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): StoredState => ({
        reviews: state.reviews,
        favourites: state.favourites,
        results: state.results,
        achievements: state.achievements,
        browseMode: state.browseMode,
        reminder: state.reminder,
        favouritesBase: state.favouritesBase,
        niches: state.niches,
        appearance: state.appearance,
        signedIn: state.signedIn,
        language: state.language,
      }),
      onRehydrateStorage: () => () => {
        // Before anything is drawn: the splash screen stays up until this.
        putInLanguage(useAppStore.getState().language);
        useAppStore.setState({ hasHydrated: true });
      },
    },
  ),
);

/** Review states for one pack, keyed by region ID. */
export function statesForPack(reviews: Record<string, ReviewRecord>, packID: string): Record<string, ReviewState> {
  const states: Record<string, ReviewState> = {};
  for (const record of Object.values(reviews)) {
    if (record.packID === packID) states[record.regionID] = record;
  }
  return states;
}
