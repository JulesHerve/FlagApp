import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { catalogEntry } from '@/data/catalog';
import { levelOf, type DirectoryFlag } from '@/lib/directory';
import { NICHE_INFO } from '@/lib/niche';
import { placeOf } from '@/lib/specimen';
import { Fonts, usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { DepthTag } from './Specimen';

/** Where a flag is from: "Brittany, France" for a region, the pack's kind otherwise. */
export function placeLine(flag: DirectoryFlag): string {
  const title = catalogEntry(flag.p)?.title ?? '';
  const place = placeOf(title);
  return place.country ?? place.kind;
}

/**
 * A flag in a grid or row: the flag on argent with its depth tag, then its name and place.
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
  const place = placeOf(catalogEntry(flag.p)?.title ?? '');
  const imageHeight = width * 0.62;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${flag.n}, ${placeLine(flag)}, ${NICHE_INFO[level].title}, depth ${depth}`}
      style={({ pressed }) => [styles.card, { width, backgroundColor: palette.card, borderColor: palette.separator, opacity: pressed ? 0.7 : 1 }, style]}>
      <View style={[styles.image, { height: imageHeight, backgroundColor: palette.specimen }]}>
        <FlagImage flag={{ asset: flag.a }} width={width - 32} height={imageHeight - 26} cornerRadius={0} mat={2} style={{ marginTop: 12 }} />
        <DepthTag
          label={badge ?? NICHE_INFO[level].title}
          level={badge ? undefined : level}
          size="small"
          style={styles.tag}
        />
      </View>
      <View style={styles.text}>
        <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>{flag.n}</Text>
        {footer === 'tag' ? (
          <Text style={[styles.place, { color: palette.secondaryText }]} numberOfLines={1}>{place.kind} · depth {depth}</Text>
        ) : (
          <Text style={[styles.place, { color: palette.secondaryText }]} numberOfLines={1}>{placeLine(flag)}</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', padding: 6 },
  image: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute', top: 6, left: 6 },
  text: { paddingHorizontal: 6, paddingTop: 8, paddingBottom: 6, gap: 2 },
  name: { fontFamily: Fonts.bold, fontSize: 15 },
  place: { fontFamily: Fonts.body, fontSize: 13 },
});
