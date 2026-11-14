import { router } from 'expo-router';
import { useEffect } from 'react';

import { useAnnouncements } from '@/services/activity';
import { useAppStore } from '@/state/store';

let showing = false;
export const setAchievementScreenShowing = (value: boolean) => {
  showing = value;
};

/**
 * Opens the achievement screen when something new is earned. It waits a moment, so a tap
 * that earned it (a heart, the last answer) and any sheet that's closing settle first.
 */
export function AchievementAnnouncer() {
  const count = useAnnouncements((s) => s.pending.length);
  const onboarded = useAppStore((s) => s.niches !== null);
  useEffect(() => {
    if (count === 0 || !onboarded || showing) return;
    const timer = setTimeout(() => {
      if (showing || useAnnouncements.getState().pending.length === 0) return;
      showing = true;
      router.push('/achievement');
    }, 700);
    return () => clearTimeout(timer);
  }, [count, onboarded]);
  return null;
}
