import { GlassView } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { FlagSource } from '@/data/types';
import { t } from '@/i18n';
import { haptics } from '@/lib/haptics';
import { levelForScore, NICHE_INFO, NicheLevel } from '@/lib/niche';
import { Fonts, usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { liquidGlass } from './Glass';
import { Icon } from './Icon';

/** An eyebrow label: Bricolage 600 at 12, in sentence case ("Zoom level", "Depth"). */
export function Mono({ style, bold, ...props }: TextProps & { bold?: boolean }) {
  const palette = usePalette();
  return <Text {...props} style={[{ fontFamily: bold ? Fonts.bold : Fonts.semibold, fontSize: 12, color: palette.secondaryText }, style]} />;
}
export const Eyebrow = Mono;

/** Big headings: Display 700, tight. */
export function Display({ style, ...props }: TextProps) {
  const palette = usePalette();
  return <Text accessibilityRole="header" {...props} style={[{ fontFamily: Fonts.display, fontSize: 32, letterSpacing: -0.8, color: palette.text }, style]} />;
}

/** How far tags and other fixed-shape labels scale with Dynamic Type. */
export const TAG_MAX_SCALE = 1.4;

/**
 * The depth scale's tag colours, getting darker as flags get rarer, with Or for the rarest:
 * Known light grey, Regional grey, Niche dark grey, Deep cut Sable with Or text, Singular Or.
 */
export const LEVEL_TAGS: Record<NicheLevel, { background: string; text: string }> = {
  [NicheLevel.Mainstream]: { background: '#D6D2CC', text: '#141312' },
  [NicheLevel.OffTheBeatenTrack]: { background: '#A39E98', text: '#141312' },
  [NicheLevel.Niche]: { background: '#615D59', text: '#FFFFFF' },
  [NicheLevel.VeryNiche]: { background: '#141312', text: '#FFD21E' },
  [NicheLevel.UltraNiche]: { background: '#FFD21E', text: '#141312' },
};

export function tagColours(level: NicheLevel, _palette?: ReturnType<typeof usePalette>) {
  return LEVEL_TAGS[level];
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
        <Text maxFontSizeMultiplier={TAG_MAX_SCALE} numberOfLines={1} style={{ fontFamily: Fonts.heavy, fontSize: size === 'small' ? 10 : 11, letterSpacing: 0.9, color: color ?? colours.text }}>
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
        <View style={{ width: poleWidth * 2, height: poleWidth * 2, borderRadius: poleWidth, backgroundColor: palette.tintFill, borderWidth: 1.5, borderColor: palette.ink }} />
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
  const content = (
    <>
      {check && selected && <Icon name="checkmark" size={13} color={palette.onTint} />}
      <Text style={[styles.chipText, { color: selected ? palette.onTint : palette.text }]}>{label}</Text>
    </>
  );
  const press = () => {
    haptics.select();
    onPress();
  };
  if (liquidGlass) {
    // iOS 26: a Liquid Glass chip, tinted when chosen.
    return (
      <GlassView glassEffectStyle="regular" isInteractive tintColor={selected ? color ?? palette.tintFill : undefined}
        style={[styles.glassChip, { opacity: disabled ? 0.45 : 1 }, style]}>
        <Pressable
          onPress={press}
          disabled={disabled}
          accessibilityRole={check ? 'checkbox' : 'button'}
          accessibilityState={check ? { checked: selected, disabled } : { selected, disabled }}
          accessibilityLabel={label}
          style={({ pressed }) => [styles.chip, { borderWidth: 0, opacity: pressed ? 0.75 : 1 }]}>
          {content}
        </Pressable>
      </GlassView>
    );
  }
  return (
    <Pressable
      onPress={press}
      disabled={disabled}
      accessibilityRole={check ? 'checkbox' : 'button'}
      accessibilityState={check ? { checked: selected, disabled } : { selected, disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? color ?? palette.tintFill : palette.card,
          borderColor: selected ? color ?? palette.tintFill : palette.separator,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
        },
        style,
      ]}>
      {content}
    </Pressable>
  );
}

/** Five segments filled up to a depth level, as on the Shelf and the Spot sheet. */
export function DepthBar({ level, style, segments = 5, color, track, highlight, thickness = 4 }: {
  level: number;
  style?: StyleProp<ViewStyle>;
  segments?: number;
  color?: string;
  /** The colour of the levels not reached yet. */
  track?: string;
  /** Picks out the current level in Or (the Favourites hero card). */
  highlight?: boolean;
  thickness?: number;
}) {
  const palette = usePalette();
  return (
    <View style={[{ flexDirection: 'row', gap: 4 }, style]} accessible accessibilityLabel={t('Depth level {level} of {segments}', { level, segments })}>
      {Array.from({ length: segments }, (_, i) => (
        <View
          key={i}
          style={{ flex: 1, height: thickness, borderRadius: thickness / 2, backgroundColor: i < level ? (highlight && i === level - 1 ? palette.tintFill : color ?? palette.ink) : track ?? palette.fill }}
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
  glassChip: { borderRadius: 999 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, borderWidth: 1 },
  chipText: { fontFamily: Fonts.semibold, fontSize: 15 },
  check: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
