import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { usePalette } from '@/theme';

import { Icon } from './Icon';

/** The person button: straight to Account & settings. */
export function ProfileButton() {
  const palette = usePalette();
  return (
    <Pressable
      onPress={() => router.push('/you/account')}
      accessibilityRole="button"
      accessibilityLabel="Account & settings"
      hitSlop={10}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: palette.separator, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name="personOutline" size={20} color={palette.text} />
    </Pressable>
  );
}

/** Opens You: your streak, progress and achievements (on Today, beside the person button). */
export function SettingsButton() {
  const palette = usePalette();
  return (
    <Pressable
      onPress={() => router.push('/you')}
      accessibilityRole="button"
      accessibilityLabel="Your streak and achievements"
      hitSlop={10}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: palette.separator, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name="sliders" size={19} color={palette.text} />
    </Pressable>
  );
}
