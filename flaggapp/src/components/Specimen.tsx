import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { FlagSource } from '@/data/types';
import { haptics } from '@/lib/haptics';
import { levelForScore, NICHE_INFO, NicheLevel } from '@/lib/niche';
import { Fonts, usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { Icon } from './Icon';

/** Catalogue text: numbers, dates and tags, in Azeret Mono. */
export function Mono({ style, bold, ...props }: TextProps & { bold?: boolean }) {
  const palette = usePalette();
  return <Text {...props} style={[{ fontFamily: bold ? Fonts.monoBold : Fonts.mono, fontSize: 11, letterSpacing: 0.6, color: palette.secondaryText }, style]} />;
}

/** Big headings, in Bricolage Grotesque. */
export function Display({ style, ...props }: TextProps) {
  const palette = usePalette();
  return <Text accessibilityRole="header" {...props} style={[{ fontFamily: Fonts.display, fontSize: 30, letterSpacing: -0.6, color: palette.text }, style]} />;
}

/** How far tags and other fixed-shape labels scale with Dynamic Type. */
export const TAG_MAX_SCALE = 1.4;

/** Deep cut and Singular flags get a gules tag; the rest are sable (argent in dark mode). */
export function tagColours(level: NicheLevel, palette: ReturnType<typeof usePalette>) {
  return level >= NicheLevel.VeryNiche ? { background: palette.tintFill, text: '#FFFFFF' } : { background: palette.ink, text: palette.onInk };
}

/**
 * A pennant-shaped catalogue tag with a swallowtail notch: "REGIONAL · 41", "DEPTH 58",
 * "NEW". Pass a level for its colour, or explicit colours.
 */
export function DepthTag({ label, level, background, color, size = 'regular', style }: {
  label: string;
  level?: NicheLevel;
  background?: string;
  color?: string;
  size?: 'regular' | 'small';
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const colours = level ? tagColours(level, palette) : { background: palette.ink, text: palette.onInk };
  const fill = background ?? colours.background;
  // Tags grow with Dynamic Type, up to a point, so their text never clips.
  const scale = Math.min(useWindowDimensions().fontScale, TAG_MAX_SCALE);
  const height = (size === 'small' ? 19 : 22) * Math.max(1, scale);
  const notch = height * 0.35;
  return (
    <View style={[styles.tag, { height }, style]} accessible accessibilityLabel={label}>
      <View style={[styles.tagBody, { backgroundColor: fill, paddingLeft: size === 'small' ? 6 : 8 }]}>
        <Text maxFontSizeMultiplier={TAG_MAX_SCALE} numberOfLines={1} style={{ fontFamily: Fonts.monoBold, fontSize: size === 'small' ? 10 : 11, letterSpacing: 0.8, color: color ?? colours.text }}>
          {label.toUpperCase()}
        </Text>
      </View>
      <Svg width={notch + 2} height={height}>
        <Path d={`M0 0H${notch + 2}L2 ${height / 2}L${notch + 2} ${height}H0Z`} fill={fill} />
      </Svg>
    </View>
  );
}

/** A flag's level and depth, "Regional · 41", with its tag colour. */
export function LevelTag({ score, size, style }: { score: number; size?: 'regular' | 'small'; style?: StyleProp<ViewStyle> }) {
  const level = levelForScore(score);
  return <DepthTag label={`${NICHE_INFO[level].title} · ${Math.round(score)}`} level={level} size={size} style={style} />;
}

/** A flag flying from a pole, as on a specimen card. */
export function PoleFlag({ asset, width, height, style }: {
  /** A bundled image name, or any flag source. */
  asset: string | FlagSource;
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const poleWidth = Math.max(3, Math.round(width * 0.025));
  const flagHeight = height * 0.62;
  return (
    <View style={[{ width, height, flexDirection: 'row' }, style]} accessibilityIgnoresInvertColors>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: poleWidth * 2, height: poleWidth * 2, borderRadius: poleWidth, backgroundColor: palette.ink }} />
        <View style={{ width: poleWidth, flex: 1, backgroundColor: palette.ink, borderBottomLeftRadius: poleWidth, borderBottomRightRadius: poleWidth }} />
      </View>
      <FlagImage
        flag={typeof asset === 'string' ? { asset } : asset}
        width={width - poleWidth * 2}
        height={flagHeight}
        cornerRadius={1}
        style={{ alignItems: 'flex-start', justifyContent: 'flex-start', marginTop: poleWidth }}
      />
    </View>
  );
}

/**
 * A flag shown as a catalogue specimen: on its pole against argent, with its number in the
 * corner and a depth tag at the foot.
 */
export function SpecimenCard({ asset, number, tag, height = 200, children, style }: {
  asset: string | FlagSource;
  /** "No. 0417" */
  number?: string;
  tag?: ReactNode;
  height?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.specimen, { backgroundColor: palette.specimen, height }, style]}>
      {number ? <Mono style={styles.number}>{number}</Mono> : null}
      <PoleFlag asset={asset} width={height * 1.2} height={height * 0.78} style={{ marginTop: height * 0.12 }} />
      {tag ? <View style={styles.tagSlot}>{tag}</View> : null}
      {children}
    </View>
  );
}

/** A pill toggle, as in "Pick your niche" and the Atlas's depth filter. */
export function Chip({ label, selected, onPress, disabled, check, color, style }: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** A bright: a dot when off, the fill (with ink text) when selected. */
  color?: string;
  /** Show a check circle, for multiple choice. */
  check?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  return (
    <Pressable
      onPress={() => {
        haptics.select();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole={check ? 'checkbox' : 'button'}
      accessibilityState={check ? { checked: selected, disabled } : { selected, disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? color ?? palette.ink : palette.card,
          borderColor: selected ? color ?? palette.ink : palette.separator,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
        },
        style,
      ]}>
      {check && (
        <View style={[styles.check, { borderColor: selected ? palette.tint : palette.tertiaryText, backgroundColor: selected ? palette.tint : 'transparent' }]}>
          {selected && <Icon name="checkmark" size={10} color="#FFFFFF" />}
        </View>
      )}
      {color && !selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />}
      <Text style={[styles.chipText, { color: selected ? (color ? '#121316' : palette.onInk) : palette.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Five segments filled up to a depth level, as on the Shelf and the Spot sheet. */
export function DepthBar({ level, style, segments = 5, color }: { level: number; style?: StyleProp<ViewStyle>; segments?: number; color?: string }) {
  const palette = usePalette();
  return (
    <View style={[{ flexDirection: 'row', gap: 4 }, style]} accessible accessibilityLabel={`Depth level ${level} of ${segments}`}>
      {Array.from({ length: segments }, (_, i) => (
        <View
          key={i}
          style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < level ? (i === level - 1 ? palette.tint : color ?? palette.ink) : palette.fill }}
        />
      ))}
    </View>
  );
}

export const textStyles = StyleSheet.create({
  title: { fontFamily: Fonts.displayBold, fontSize: 20, letterSpacing: -0.3 } satisfies TextStyle,
  body: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21 } satisfies TextStyle,
  semibold: { fontFamily: Fonts.semibold, fontSize: 15 } satisfies TextStyle,
});

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignSelf: 'flex-start' },
  tagBody: { justifyContent: 'center', paddingRight: 2, borderTopLeftRadius: 2, borderBottomLeftRadius: 2 },
  specimen: { borderRadius: 20, alignItems: 'center', overflow: 'hidden' },
  number: { position: 'absolute', top: 12, left: 14 },
  tagSlot: { position: 'absolute', left: 14, bottom: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1 },
  chipText: { fontFamily: Fonts.semibold, fontSize: 14 },
  check: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
