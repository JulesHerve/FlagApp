import { StyleSheet, Text, View } from 'react-native';

import { MASTERY_COLORS, MASTERY_LEVELS, MASTERY_TITLES, type Mastery } from '@/lib/srs';
import { Fonts, MapPalette, usePalette } from '@/theme';

export function MasteryLegend({ counts }: { counts: Record<Mastery, number> }) {
  const palette = usePalette();
  return (
    <View style={styles.legend}>
      {MASTERY_LEVELS.map((level) => (
        <View key={level} style={styles.item} accessible accessibilityLabel={`${counts[level]} ${MASTERY_TITLES[level]}`}>
          <View style={[styles.swatch, { backgroundColor: MASTERY_COLORS[level] }]} />
          <View>
            <Text style={{ color: palette.text, fontFamily: Fonts.bold, fontVariant: ['tabular-nums'] }}>{counts[level]}</Text>
            <Text style={{ color: palette.secondaryText, fontSize: 11 }}>{MASTERY_TITLES[level]}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12 },
  item: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 14, height: 14, borderRadius: 3, borderWidth: StyleSheet.hairlineWidth, borderColor: MapPalette.border },
});
