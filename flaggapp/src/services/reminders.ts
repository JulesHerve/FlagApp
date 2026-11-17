import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { streakSummary } from '@/lib/daily';
import { addDays, startOfDay } from '@/lib/random';
import { useAppStore } from '@/state/store';

/**
 * The daily practice reminder. Instead of one repeating notification, the next week's
 * reminders are scheduled one by one, so today's can be skipped once you've practised.
 * Local notifications work in Expo Go as well as in builds.
 */
const IDENTIFIERS = Array.from({ length: 7 }, (_, i) => `daily-reminder-${i}`);

export const remindersSupported = Platform.OS !== 'web';

/**
 * Android shows notifications through channels people can tune in system settings; the
 * reminder gets its own. Android 13+ only asks for notification permission once a channel
 * exists, so this runs before the permission request too.
 */
const ANDROID_CHANNEL_ID = 'daily-reminder';
let channelReady: Promise<unknown> | null = null;

function ensureAndroidChannel(): Promise<unknown> {
  if (Platform.OS !== 'android') return Promise.resolve();
  channelReady ??= Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Daily reminder',
    description: "A nudge when today's daily challenge is ready.",
    importance: AndroidImportance.DEFAULT,
  }).catch(() => null);
  return channelReady;
}

export function configureNotifications(): void {
  if (!remindersSupported) return;
  void ensureAndroidChannel();
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function requestReminderPermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  await ensureAndroidChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function rescheduleReminders(now = new Date()): Promise<void> {
  if (!remindersSupported) return;
  await Promise.all(IDENTIFIERS.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
  const { reminder, results } = useAppStore.getState();
  if (!reminder.enabled) return;
  await ensureAndroidChannel();
  const streak = streakSummary(results.map((result) => result.date), now);
  const today = startOfDay(now);

  for (let offset = 0; offset < IDENTIFIERS.length; offset++) {
    const day = addDays(today, offset);
    const fireDate = new Date(day.getFullYear(), day.getMonth(), day.getDate(), reminder.hour, reminder.minute);
    if (fireDate <= now || (offset === 0 && streak.practisedToday)) continue;
    // The streak is still alive on the next reminder: today's if you haven't practised yet,
    // otherwise tomorrow's.
    const isNextReminder = offset === (streak.practisedToday ? 1 : 0);
    const content = isNextReminder && streak.current > 0
      ? { title: `Keep your ${streak.current}-day streak going 🔥`, body: "Today's daily challenge is ready: 10 flags, about two minutes." }
      : { title: "Today's daily challenge is ready", body: '10 flags, about two minutes. Can you get them all?' };
    await Notifications.scheduleNotificationAsync({
      identifier: IDENTIFIERS[offset],
      content: { ...content, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireDate, channelId: ANDROID_CHANNEL_ID },
    });
  }
}
