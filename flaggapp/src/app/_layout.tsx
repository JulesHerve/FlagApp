import { AzeretMono_500Medium } from '@expo-google-fonts/azeret-mono/500Medium';
import { AzeretMono_700Bold } from '@expo-google-fonts/azeret-mono/700Bold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Appearance, AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AchievementAnnouncer } from '@/components/AchievementUnlocked';
import { useStackOptions } from '@/components/navigation';
import { checkAchievements } from '@/services/activity';
import { startAuth } from '@/services/auth';
import { startPurchases } from '@/services/purchases';
import { shareStreak, startWidgetSync } from '@/services/widgets';
import { configureNotifications, rescheduleReminders } from '@/services/reminders';
import { syncNow } from '@/services/sync';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette, useScheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
configureNotifications();

export default function RootLayout() {
  const scheme = useScheme();
  const appearance = useAppStore((s) => s.appearance) ?? 'system';
  const palette = usePalette();
  const stackOptions = useStackOptions();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const onboarded = useAppStore((s) => s.niches !== null);
  const [fontsLoaded, fontError] = useFonts({
    [Fonts.display]: BricolageGrotesque_800ExtraBold,
    [Fonts.displayBold]: BricolageGrotesque_700Bold,
    [Fonts.body]: InstrumentSans_400Regular,
    [Fonts.medium]: InstrumentSans_500Medium,
    [Fonts.semibold]: InstrumentSans_600SemiBold,
    [Fonts.bold]: InstrumentSans_700Bold,
    [Fonts.mono]: AzeretMono_500Medium,
    [Fonts.monoBold]: AzeretMono_700Bold,
  });
  // Without the fonts the app still works in system type.
  const ready = hasHydrated && (fontsLoaded || fontError != null);

  useEffect(() => {
    const stopAuth = startAuth();
    void startPurchases();
    const stopWidgetSync = startWidgetSync();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        shareStreak();
        void syncNow();
        void rescheduleReminders().catch(() => {});
      }
    });
    return () => {
      stopAuth();
      stopWidgetSync();
      subscription.remove();
    };
  }, []);

  // Native views (tab bar, sheets, keyboards) follow the appearance setting too.
  useEffect(() => {
    // Not available on the web, where the palette follows the setting on its own.
    if (typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(appearance === 'system' ? 'unspecified' : appearance);
    }
  }, [appearance]);

  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync().catch(() => {});
    checkAchievements();
    void rescheduleReminders().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  const theme = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={{ ...theme, colors: { ...theme.colors, primary: palette.tint, background: palette.background, card: palette.background, text: palette.text } }}>
        <Stack screenOptions={stackOptions}>
          <Stack.Protected guard={onboarded}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="quiz-setup" options={{ presentation: 'modal', title: 'Play' }} />
            <Stack.Screen name="quiz" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
            <Stack.Screen name="study" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
            <Stack.Screen name="paywall" options={{ presentation: 'modal', title: '' }} />
            <Stack.Screen name="region" options={{ presentation: 'modal', title: '' }} />
            <Stack.Screen name="share" options={{ presentation: 'modal', title: 'Share' }} />
            <Stack.Screen name="you" options={{ presentation: 'modal', headerShown: false }} />
            <Stack.Screen name="share-flag" options={{ presentation: 'modal', title: 'Share' }} />
            <Stack.Screen name="share-shelf" options={{ presentation: 'modal', title: 'Share your favourites' }} />
            <Stack.Screen name="niches" options={{ presentation: 'modal', title: 'Your niches' }} />
            <Stack.Screen name="achievement" options={{ presentation: 'fullScreenModal', animation: 'fade', headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="share-badge" options={{ presentation: 'modal', title: 'Share your badge' }} />
          </Stack.Protected>
          <Stack.Protected guard={!onboarded}>
            <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
          </Stack.Protected>
        </Stack>
        <AchievementAnnouncer />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
