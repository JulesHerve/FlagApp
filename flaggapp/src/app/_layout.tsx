import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AchievementToast } from '@/components/AchievementToast';
import { checkAchievements } from '@/services/activity';
import { startAuth } from '@/services/auth';
import { startPurchases } from '@/services/purchases';
import { configureNotifications, rescheduleReminders } from '@/services/reminders';
import { syncNow } from '@/services/sync';
import { useAppStore } from '@/state/store';

SplashScreen.preventAutoHideAsync().catch(() => {});
configureNotifications();

export default function RootLayout() {
  const scheme = useColorScheme();
  const hasHydrated = useAppStore((s) => s.hasHydrated);

  useEffect(() => {
    const stopAuth = startAuth();
    void startPurchases();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncNow();
        void rescheduleReminders().catch(() => {});
      }
    });
    return () => {
      stopAuth();
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    void SplashScreen.hideAsync().catch(() => {});
    checkAchievements();
    void rescheduleReminders().catch(() => {});
  }, [hasHydrated]);

  if (!hasHydrated) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="quiz-setup" options={{ presentation: 'modal', title: 'Play' }} />
          <Stack.Screen name="quiz" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
          <Stack.Screen name="study" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
          <Stack.Screen name="paywall" options={{ presentation: 'modal', title: '' }} />
          <Stack.Screen name="region" options={{ presentation: 'modal', title: '' }} />
          <Stack.Screen name="share" options={{ presentation: 'modal', title: 'Share' }} />
          <Stack.Screen name="catch-flag" options={{ presentation: 'modal', title: 'Catch a flag' }} />
        </Stack>
        <AchievementToast />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
