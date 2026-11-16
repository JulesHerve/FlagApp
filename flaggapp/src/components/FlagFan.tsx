import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Fonts, usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { Icon } from './Icon';

/** Flags fanned out before "Unfold", and how each one leans. */
export const FAN = 6;
const FAN_ANGLES = [-4, 3, -2, 4, -3, 2];

/** "Sonsorol, Gudja, Chuuk and 20 more" */
export function namesSummary(names: string[]): string {
  if (names.length <= 3) return names.join(', ');
  return `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`;
}

/**
 * A pile of flags, the first six fanned out like cards, with "+N", a line naming a few and
 * an Unfold button. Used folded on Favourites and for the flags you know on Atlas. Sized to
 * fit inside a card with 16px padding on a page with 16px padding.
 */
export function FlagFan({ assets, names, noun, onUnfold }: {
  assets: string[];
  names: string[];
  /** "favourites", "flags you know": for the button's label. */
  noun: string;
  onUnfold: () => void;
}) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  // Six framed flags overlapping by 42% must fit inside the card: the page and card padding
  // (64), the frames (6 each), room for the tilt and the "+N" badge.
  const room = Math.min(width, 700) - 64 - 12 - 30;
  const fanWidth = Math.min(92, Math.floor((room - FAN * 6) / (FAN - (FAN - 1) * 0.42)));
  const overlap = fanWidth * 0.42;
  return (
    <>
      <Pressable onPress={onUnfold} accessibilityRole="button" accessibilityLabel={`Unfold all ${assets.length} ${noun}`}>
        <View style={styles.fan}>
          {assets.slice(0, FAN).map((asset, i) => (
            <View
              key={asset}
              style={[styles.fanFlag, { marginLeft: i === 0 ? 0 : -overlap, zIndex: FAN - i, transform: [{ rotate: `${FAN_ANGLES[i]}deg` }] }]}>
              <FlagImage flag={{ asset }} width={fanWidth} height={fanWidth * 0.66} cornerRadius={0} />
            </View>
          ))}
          {assets.length > FAN && (
            <View style={[styles.more, { backgroundColor: '#141312' }]}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: '#FFD21E' }}>+{assets.length - FAN}</Text>
            </View>
          )}
        </View>
      </Pressable>
      <View style={styles.footer}>
        <Text style={{ flex: 1, fontFamily: Fonts.body, fontSize: 14, color: palette.secondaryText }} numberOfLines={2}>
          {namesSummary(names)}
        </Text>
        <Pressable
          onPress={onUnfold}
          accessibilityRole="button"
          style={({ pressed }) => [styles.foldButton, { borderColor: palette.separator, backgroundColor: palette.card, opacity: pressed ? 0.6 : 1 }]}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: palette.text }}>Unfold</Text>
          <Icon name="chevronDown" size={13} color={palette.text} />
        </Pressable>
      </View>
    </>
  );
}

/** The full-width "Fold away" button under an unfolded pile. */
export function FoldAwayButton({ onPress }: { onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.foldWide, { borderColor: palette.separator, backgroundColor: palette.card, opacity: pressed ? 0.6 : 1 }]}>
      <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: palette.text }}>Fold away</Text>
      <Icon name="chevronUp" size={13} color={palette.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fan: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingLeft: 4 },
  fanFlag: {
    backgroundColor: '#FFFFFF', padding: 3, borderRadius: 3,
    shadowColor: '#000000', shadowOpacity: 0.22, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  more: { marginLeft: -22, zIndex: 10, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, alignSelf: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  foldButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  foldWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingVertical: 12 },
});
