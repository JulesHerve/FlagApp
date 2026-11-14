import { router, Stack } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { useStackOptions } from '@/components/navigation';
import { Fonts, usePalette } from '@/theme';

/** You opens as a sheet over the tabs: swipe it down, or tap Done. */
function DoneButton() {
  const palette = usePalette();
  return (
    <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={10}>
      <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 17 }}>Done</Text>
    </Pressable>
  );
}

// Opening /you/account straight from Today still puts You underneath it, for Back.
export const unstable_settings = { initialRouteName: 'index' };

export default function YouLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: 'You', headerRight: () => <DoneButton /> }} />
      <Stack.Screen name="account" options={{ title: 'Account & settings' }} />
      <Stack.Screen name="achievements" options={{ title: 'Achievements' }} />
      <Stack.Screen name="credits" options={{ title: 'Data sources' }} />
    </Stack>
  );
}
