import { BricolageGrotesque_400Regular } from '@expo-google-fonts/bricolage-grotesque/400Regular';
import { BricolageGrotesque_500Medium } from '@expo-google-fonts/bricolage-grotesque/500Medium';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Appearance, AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AchievementAnnouncer } from '@/components/AchievementUnlocked';
import { keyedByLanguage } from '@/components/KeyedByLanguage';
import { useStackOptions } from '@/components/navigation';
import { checkAchievements } from '@/services/activity';
import { startAuth, useSignedIn } from '@/services/auth';
import { startCrashReports, withCrashReports } from '@/services/crashReports';
import { shareStreak, startWidgetSync } from '@/services/widgets';
import { configureNotifications, rescheduleReminders } from '@/services/reminders';
import { syncNow } from '@/services/sync';
import { useAppStore } from '@/state/store';
import { usePalette, useScheme } from '@/theme';
import { KeyboardBar } from '@/components/KeyboardBar';
import { onLanguageChange, useT } from '@/i18n';

startCrashReports();
SplashScreen.preventAutoHideAsync().catch(() => {});
configureNotifications();

// A widget or a link opens its page over the tabs, so closing it always leads into the app.
export const unstable_settings = { initialRouteName: '(tabs)' };

function RootLayout() {
  const t = useT();
  const scheme = useScheme();
  const appearance = useAppStore((s) => s.appearance) ?? 'system';
  const palette = usePalette();
  const stackOptions = useStackOptions();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const onboarded = useAppStore((s) => s.niches !== null);
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
  });
  // Without the fonts the app still works in system type.
  const signedIn = useSignedIn();
  const ready = hasHydrated && signedIn !== null && (fontsLoaded || fontError != null);

  useEffect(() => {
    const stopAuth = startAuth();
    const stopWidgetSync = startWidgetSync();
    // The reminders already scheduled are in the old language.
    const stopLanguage = onLanguageChange(() => void rescheduleReminders().catch(() => {}));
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
      stopLanguage();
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
        <Stack screenOptions={stackOptions} screenLayout={keyedByLanguage}>
          <Stack.Protected guard={signedIn === true && onboarded}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="quiz-setup" options={{ presentation: 'modal', title: t('Play') }} />
            <Stack.Screen name="quiz" options={{ presentation: 'fullScreenModal', gestureEnabled: false, headerShown: false }} />
            <Stack.Screen name="study" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
            {/* Still a sheet (swipe down to close), but it fades in instead of springing up. */}
            <Stack.Screen name="region" options={{ presentation: 'modal', animation: 'fade', title: '' }} />
            {/* Full screen, so dragging the map never pulls a sheet down. */}
            <Stack.Screen name="atlas-map" options={{ presentation: 'fullScreenModal', title: '' }} />
            <Stack.Screen name="share" options={{ presentation: 'modal', title: t('Share') }} />
            <Stack.Screen name="you" options={{ presentation: 'modal', headerShown: false }} />
            <Stack.Screen name="share-flag" options={{ presentation: 'modal', title: t('Share') }} />
            <Stack.Screen name="share-shelf" options={{ presentation: 'modal', title: t('Share your favourites') }} />
            <Stack.Screen name="niches" options={{ presentation: 'modal', title: t('Your niches') }} />
            <Stack.Screen name="achievement" options={{ presentation: 'fullScreenModal', animation: 'fade', headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="share-badge" options={{ presentation: 'modal', title: t('Share your badge') }} />
          </Stack.Protected>
          {/* Nobody gets further without an account. */}
          <Stack.Protected guard={signedIn === false}>
            <Stack.Screen name="sign-in" options={{ headerShown: false, animation: 'fade' }} />
          </Stack.Protected>
          <Stack.Protected guard={signedIn === true && !onboarded}>
            <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
          </Stack.Protected>
        </Stack>
        <AchievementAnnouncer />
        <KeyboardBar />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

export default withCrashReports(RootLayout);
