import { router, Stack } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { KeyedByLanguage } from '@/components/KeyedByLanguage';
import { useStackOptions } from '@/components/navigation';
import { useT } from '@/i18n';
import { nativeChrome } from '@/lib/nativeChrome';
import { Fonts, usePalette } from '@/theme';

/** You opens as a sheet over the tabs: swipe it down, or tap Done. (iOS: the system ✓, in index.tsx.) */
function DoneText() {
  const t = useT();
  const palette = usePalette();
  return (
    <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={10}>
      <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 17 }}>{t('Done')}</Text>
    </Pressable>
  );
}

// Opening /you/account straight from Today still puts You underneath it, for Back.
export const unstable_settings = { initialRouteName: 'index' };

export default function YouLayout() {
  const t = useT();
  return (
    <Stack screenOptions={useStackOptions()} screenLayout={KeyedByLanguage}>
      <Stack.Screen name="index" options={nativeChrome ? { title: t('You') } : { title: t('You'), headerRight: () => <DoneText /> }} />
      <Stack.Screen name="account" options={{ title: t('Account & settings') }} />
      <Stack.Screen name="language" options={{ title: t('Language') }} />
      <Stack.Screen name="achievements" options={{ title: t('Achievements') }} />
      <Stack.Screen name="credits" options={{ title: t('Data sources') }} />
    </Stack>
  );
}
