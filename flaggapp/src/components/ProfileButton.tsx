import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { usePalette } from '@/theme';

import { Icon } from './Icon';

/** Opens You: progress, achievements, niches and account. */
export function ProfileButton() {
  const palette = usePalette();
  return (
    <Pressable
      onPress={() => router.push('/you')}
      accessibilityRole="button"
      accessibilityLabel="You: progress, achievements and settings"
      hitSlop={10}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name="person" size={20} color={palette.text} />
    </Pressable>
  );
}

/** Straight to Account & settings, from Today. */
export function SettingsButton() {
  const palette = usePalette();
  return (
    <Pressable
      onPress={() => router.push('/you/account')}
      accessibilityRole="button"
      accessibilityLabel="Settings"
      hitSlop={10}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name="gear" size={20} color={palette.text} />
    </Pressable>
  );
}
