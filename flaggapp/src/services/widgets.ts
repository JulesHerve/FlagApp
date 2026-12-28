import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { language, onLanguageChange } from '@/i18n';
import { dayNumber } from '@/lib/random';
import { streakSummary } from '@/lib/daily';
import { useAppStore } from '@/state/store';

/**
 * Shares the streak with the Daily Streak widget through the app group in app.config.ts.
 * The widget gets the days you practised (not a finished streak) and works the streak out
 * itself, so it turns to "Not yet" at midnight without the app being opened.
 */
const appGroup: string | undefined = Constants.expoConfig?.extra?.appGroup;

type Storage = { set: (key: string, value: string | number) => void };
type StorageModule = { ExtensionStorage: { new (group: string): Storage; reloadWidget: (name?: string) => void } };

function storageModule(): StorageModule | null {
  if (Platform.OS !== 'ios' || !appGroup) return null;
  try {
    // Native module from @bacons/apple-targets; missing in Expo Go and on the web.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@bacons/apple-targets') as StorageModule;
  } catch {
    return null;
  }
}

/** Days kept for the widget: enough for any streak someone is likely to have. */
const DAYS_KEPT = 800;

let lastWritten = '';
let lastLanguage = '';

/** Tells the widgets which language the app is in, so they match it rather than the phone. */
export function shareLanguage(): void {
  const module = storageModule();
  if (!module || !appGroup || language() === lastLanguage) return;
  try {
    new module.ExtensionStorage(appGroup).set('language', language());
    module.ExtensionStorage.reloadWidget();
    lastLanguage = language();
  } catch {
    // Without the app group the widgets use the phone's language.
  }
}

export function shareStreak(): void {
  const module = storageModule();
  if (!module || !appGroup) return;
  const dates = useAppStore.getState().results.map((result) => result.date);
  const today = dayNumber(new Date());
  const days = [...new Set(dates.map((date) => dayNumber(new Date(date))))].filter((day) => day > today - DAYS_KEPT).sort((a, b) => a - b);
  const payload = days.join(',');
  if (payload === lastWritten) return;
  try {
    const storage = new module.ExtensionStorage(appGroup);
    storage.set('streakDays', payload);
    storage.set('streakLongest', streakSummary(dates).longest);
    module.ExtensionStorage.reloadWidget('DailyStreak');
    lastWritten = payload;
  } catch {
    // Without the app group entitlement (EXPO_PUBLIC_APP_GROUP=off) there's nothing to share.
  }
}

/** Keeps the widget in step with the app: now, and whenever a quiz or session is recorded. */
export function startWidgetSync(): () => void {
  shareStreak();
  shareLanguage();
  const stopLanguage = onLanguageChange(shareLanguage);
  const stopStreak = useAppStore.subscribe((state, previous) => {
    if (state.results !== previous.results) shareStreak();
  });
  return () => {
    stopLanguage();
    stopStreak();
  };
}
