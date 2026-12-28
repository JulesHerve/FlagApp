import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { catalogEntry } from '@/data/catalog';
import { t } from '@/i18n';
import { levelOf, type DirectoryFlag } from '@/lib/directory';
import { NICHE_INFO } from '@/lib/niche';
import { placeOf } from '@/lib/specimen';
import { Fonts, usePalette } from '@/theme';

import { ColourTile } from './ColourField';
import { DepthTag } from './Specimen';

/** Where a flag is from: "Brittany, France" for a region, the pack's kind otherwise. */
export function placeLine(flag: DirectoryFlag): string {
  const entry = catalogEntry(flag.p);
  const place = placeOf(entry?.title ?? '', entry?.english);
  return place.country ?? place.kind;
}

/**
 * A flag in a grid or row: the flag on its own colour with its depth tag, then its name and place.
 * `footer` "tag" shows "TOWN · 38" under the name instead of the place, as on Today.
 */
export function FlagCard({ flag, onPress, width, footer = 'place', badge, style }: {
  flag: DirectoryFlag;
  onPress: () => void;
  width: number;
  footer?: 'place' | 'tag';
  /** Replaces the depth tag, e.g. "NEW". */
  badge?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const level = levelOf(flag);
  const depth = Math.round(flag.s);
  const entry = catalogEntry(flag.p);
  const place = placeOf(entry?.title ?? '', entry?.english);
  const imageHeight = width * 0.62;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('{name}, {place}, {level}, depth {depth}', { name: flag.n, place: placeLine(flag), level: NICHE_INFO[level].title, depth })}
      style={({ pressed }) => [styles.card, { width, backgroundColor: palette.card, borderColor: palette.separator, opacity: pressed ? 0.7 : 1 }, style]}>
      {/* On the flag's own colour, as in Favourites. */}
      <ColourTile flag={{ asset: flag.a }} width={width - 14} height={imageHeight}>
        <DepthTag
          label={badge ?? NICHE_INFO[level].title}
          level={badge ? undefined : level}
          size="small"
          style={styles.tag}
        />
      </ColourTile>
      <View style={styles.text}>
        <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>{flag.n}</Text>
        {footer === 'tag' ? (
          <Text style={[styles.place, { color: palette.secondaryText }]} numberOfLines={1}>{t('{kind} · depth {depth}', { kind: place.kind, depth })}</Text>
        ) : (
          <Text style={[styles.place, { color: palette.secondaryText }]} numberOfLines={1}>{placeLine(flag)}</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', padding: 6 },
  tag: { position: 'absolute', top: 6, left: 6 },
  text: { paddingHorizontal: 6, paddingTop: 8, paddingBottom: 6, gap: 2 },
  name: { fontFamily: Fonts.bold, fontSize: 15 },
  place: { fontFamily: Fonts.body, fontSize: 13 },
});
