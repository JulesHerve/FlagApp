import Constants from 'expo-constants';
import { Platform } from 'react-native';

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

/**
 * Android: redraws the home-screen widgets (src/widgets) with the latest streak and today's
 * flag. They also update themselves every half hour.
 */
function refreshAndroidWidgets(): void {
  if (Platform.OS !== 'android') return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requestWidgetUpdate } = require('react-native-android-widget') as typeof import('react-native-android-widget');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { renderWidgetFor, WIDGET_NAMES } = require('@/widgets/handler') as typeof import('@/widgets/handler');
    for (const widgetName of Object.values(WIDGET_NAMES)) {
      void requestWidgetUpdate({
        widgetName,
        renderWidget: (info) => renderWidgetFor(widgetName, info.width, info.height),
      }).catch(() => {});
    }
  } catch {
    // Missing in Expo Go: there are no widgets to update.
  }
}

export function shareStreak(): void {
  refreshAndroidWidgets();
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
  return useAppStore.subscribe((state, previous) => {
    if (state.results !== previous.results) shareStreak();
  });
}
