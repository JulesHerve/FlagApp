import { StyleSheet, Text, View } from 'react-native';

import { MASTERY_COLORS, MASTERY_LEVELS, MASTERY_TITLES, type Mastery } from '@/lib/srs';
import { Fonts, MapPalette, usePalette } from '@/theme';

/** New, Learning, Familiar and Mastered with their counts. `dark` for the Atlas's map card. */
export function MasteryLegend({ counts, dark }: { counts: Record<Mastery, number>; dark?: boolean }) {
  const palette = usePalette();
  const text = dark ? '#FFFFFF' : palette.text;
  const muted = dark ? '#D6D2CC' : palette.secondaryText;
  return (
    <View style={[styles.legend, dark && { backgroundColor: '#141312' }]}>
      {MASTERY_LEVELS.map((level) => (
        <View key={level} style={styles.item} accessible accessibilityLabel={`${counts[level]} ${MASTERY_TITLES[level]}`}>
          <View style={[styles.swatch, { backgroundColor: MASTERY_COLORS[level], borderColor: dark ? '#615D59' : MapPalette.border }]} />
          <View>
            <Text style={{ color: text, fontFamily: Fonts.bold, fontSize: 16, fontVariant: ['tabular-nums'] }}>{counts[level]}</Text>
            <Text style={{ color: muted, fontFamily: Fonts.medium, fontSize: 12 }}>{MASTERY_TITLES[level]}</Text>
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
});
