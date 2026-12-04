import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Region } from '@/data/regions';
import { Mastery, MASTERY_COLORS } from '@/lib/srs';
import { usePalette } from '@/theme';

import { ColourTile } from './ColourField';

/** A flag in a grid, on its own colour as in Favourites, with a mastery dot by its name. */
export function FlagTile({ region, mastery, onPress, width = 96 }: {
  region: Region;
  mastery?: Mastery;
  onPress: () => void;
  width?: number;
}) {
  const palette = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={region.name}
      style={({ pressed }) => [styles.tile, { width, opacity: pressed ? 0.6 : 1 }]}>
      <ColourTile flag={region.flag} width={width} height={Math.round(width * 0.72)} />
      <View style={styles.caption}>
        {mastery != null && mastery !== Mastery.New && (
          <View style={[styles.dot, { backgroundColor: MASTERY_COLORS[mastery], borderColor: palette.separator }]} />
        )}
        <Text style={{ color: palette.text, fontSize: 12, textAlign: 'center', flexShrink: 1 }} numberOfLines={2}>{region.name}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', gap: 6, paddingVertical: 6 },
  caption: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: StyleSheet.hairlineWidth },
});
