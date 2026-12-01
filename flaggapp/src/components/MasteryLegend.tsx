import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { MASTERY_COLORS, MASTERY_LEVELS, MASTERY_TITLES, type Mastery } from '@/lib/srs';
import { Fonts, MapPalette, usePalette } from '@/theme';

/** New, Learning, Familiar and Mastered with their counts. `dark` for the Atlas's map card. */
export function MasteryLegend({ counts, dark, compact, style }: {
  counts: Record<Mastery, number>;
  dark?: boolean;
  /** Smaller, with no padding of its own: to sit beside something else in a row. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const text = dark ? '#FFFFFF' : palette.text;
  const muted = dark ? '#D6D2CC' : palette.secondaryText;
  return (
    <View style={[styles.legend, compact && styles.compact, dark && { backgroundColor: '#141312' }, style]}>
      {MASTERY_LEVELS.map((level) => (
        <View key={level} style={[styles.item, compact && { gap: 4 }]} accessible accessibilityLabel={`${counts[level]} ${MASTERY_TITLES[level]}`}>
          <View style={[styles.swatch, compact && styles.smallSwatch, { backgroundColor: MASTERY_COLORS[level], borderColor: dark ? '#615D59' : MapPalette.border }]} />
          <View>
            <Text style={{ color: text, fontFamily: Fonts.bold, fontSize: compact ? 14 : 16, fontVariant: ['tabular-nums'] }}>{counts[level]}</Text>
            <Text style={{ color: muted, fontFamily: Fonts.medium, fontSize: compact ? 10 : 12 }} numberOfLines={1}>{MASTERY_TITLES[level]}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12 },
  item: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 16, height: 16, borderRadius: 4, borderWidth: 1 },
  compact: { paddingHorizontal: 0, paddingVertical: 0, gap: 6 },
  smallSwatch: { width: 11, height: 11, borderRadius: 3 },
});
