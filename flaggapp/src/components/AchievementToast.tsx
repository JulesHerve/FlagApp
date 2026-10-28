import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dismissAnnouncement, useAnnouncements } from '@/services/activity';
import { Fonts, usePalette } from '@/theme';

import { Icon } from './Icon';

/** Announces newly earned achievements, one at a time. */
export function AchievementToast() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const achievement = useAnnouncements((s) => s.pending[0]);

  useEffect(() => {
    if (!achievement) return;
    const timer = setTimeout(dismissAnnouncement, 3500);
    return () => clearTimeout(timer);
  }, [achievement]);

  if (!achievement) return null;
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 8, alignItems: 'center' }]}>
      <Pressable
        onPress={dismissAnnouncement}
        accessibilityRole="alert"
        accessibilityLabel={`Achievement unlocked: ${achievement.title}. ${achievement.detail}`}
        style={[styles.toast, { backgroundColor: palette.card }]}>
        <View style={[styles.icon, { backgroundColor: palette.blush }]}>
          <Icon name={achievement.icon} size={22} color={palette.tint} />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text style={{ color: palette.secondaryText, fontSize: 10, fontFamily: Fonts.mono, letterSpacing: 0.8 }}>ACHIEVEMENT UNLOCKED</Text>
          <Text style={{ color: palette.text, fontSize: 17, fontFamily: Fonts.displayBold }}>{achievement.title}</Text>
          <Text style={{ color: palette.secondaryText, fontSize: 13, fontFamily: Fonts.body }}>{achievement.detail}</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 18,
    maxWidth: 420, marginHorizontal: 16,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
