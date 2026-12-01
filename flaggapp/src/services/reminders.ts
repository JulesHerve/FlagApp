import * as Notifications from 'expo-notifications';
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

export function configureNotifications(): void {
  if (!remindersSupported) return;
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
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/** Fires a reminder in a few seconds, so you can check notifications reach you. */
export async function sendTestReminder(): Promise<void> {
  if (!remindersSupported) return;
  await Notifications.scheduleNotificationAsync({
    identifier: 'test-reminder',
    content: { title: "Today's daily challenge is ready", body: 'This is a test: reminders are working.', sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
  });
}

/** Whether today's reminder is skipped because you've already practised today. */
export function skippedToday(now = new Date()): boolean {
  const { results } = useAppStore.getState();
  return streakSummary(results.map((result) => result.date), now).practisedToday;
}

let queue: Promise<void> = Promise.resolve();

/**
 * Replaces the scheduled reminders with the next week's. Calls are queued, so two at once
 * (the app coming to the front just as a quiz ends) can't cancel each other's reminders.
 */
export function rescheduleReminders(now = new Date()): Promise<void> {
  const run = queue.then(() => schedule(now));
  queue = run.catch(() => {});
  return run;
}

async function schedule(now: Date): Promise<void> {
  if (!remindersSupported) return;
  await Promise.all(IDENTIFIERS.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
  const { reminder, results } = useAppStore.getState();
  if (!reminder.enabled) return;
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
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireDate },
    });
  }
}
