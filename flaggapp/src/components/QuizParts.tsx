import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { FlagSource } from '@/data/types';
import { flagShape, flagSignatures, flagTone } from '@/data/directory';
import { flagRatio, placeOf, tincturesOf } from '@/lib/specimen';
import { MYSTERY_CLUES, MYSTERY_POINTS, type GameMode } from '@/lib/quiz';
import { Fonts, SWATCHES, usePalette, type Swatch } from '@/theme';

import { FramedFlag } from './ColourField';
import { Icon } from './Icon';

const ink = '#121316';

/** Each game mode's colour, for its icon tile. */
export const MODE_COLOURS: Record<GameMode, Swatch> = {
  flagToName: SWATCHES[0],
  nameToFlag: SWATCHES[1],
  typeName: SWATCHES[2],
  mystery: SWATCHES[0],
  duel: SWATCHES[1],
  findOnMap: SWATCHES[2],
};

/** A game mode's icon on its colour, in a rounded square. */
export function ModeIcon({ mode, icon, size = 36 }: { mode: GameMode; icon: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: MODE_COLOURS[mode].background, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.52} color={MODE_COLOURS[mode].foreground} />
    </View>
  );
}

/** The quiz flag: framed on its own colour field, like the flag of the day. */
export function QuizFlag({ flag, width, height = width * 0.64, style }: {
  flag: FlagSource;
  width: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const tone = flagTone(flag.asset);
  return (
    <View style={[styles.field, { width, height, backgroundColor: tone.background }, style]}>
      <FramedFlag flag={flag} maxWidth={width - 48} maxHeight={height - 40} />
    </View>
  );
}

/** A ✓ or ✗ in a circle, so right and wrong never rely on colour alone. */
export function ResultBadge({ correct, size = 24, onOption, style }: {
  correct: boolean;
  size?: number;
  /** Sitting on an answered option (Or or Sable): the inverse colours, so it stands out. */
  onOption?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  // Right: Or with a Sable tick (Sable with an Or tick on an Or option). Wrong: Sable with a
  // white cross (white with a Sable cross on a Sable option).
  const background = correct ? (onOption ? '#141312' : '#FFD21E') : onOption ? '#FFFFFF' : '#141312';
  const foreground = correct ? (onOption ? '#FFD21E' : '#141312') : onOption ? '#141312' : '#FFFFFF';
  return (
    <View
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }, style]}
      accessibilityLabel={correct ? 'Right' : 'Wrong'}>
      <Icon name={correct ? 'checkmark' : 'xmark'} size={size * 0.5} color={foreground} />
    </View>
  );
}

/**
 * Answer feedback in motion: a right answer gives a little pulse, a wrong one a shake.
 * Plays when `look` changes; does nothing with Reduce Motion on.
 */
export function AnswerMotion({ look, children, style }: { look: 'idle' | 'correct' | 'wrong' | 'dimmed'; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const shift = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    if (look === 'correct') {
      scale.value = withSequence(withTiming(1.06, { duration: 120 }), withSpring(1, { damping: 8, stiffness: 220 }));
    } else if (look === 'wrong') {
      shift.value = withSequence(
        withTiming(-9, { duration: 50 }), withTiming(9, { duration: 70 }), withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 60 }), withTiming(0, { duration: 50 }),
      );
    }
  }, [look, reduceMotion, scale, shift]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }, { scale: scale.value }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/**
 * Mystery Specimen: the clues so far, each on its own card. The first is the flag's colour
 * field; the last is the flag itself.
 */
export function MysteryClues({ flag, packTitle, shown, width }: { flag: FlagSource; packTitle: string; shown: number; width: number }) {
  const palette = usePalette();
  const asset = flag.asset;
  const tone = flagTone(asset);
  const shape = asset ? flagShape(asset) : undefined;
  const signature = asset ? flagSignatures(asset) : null;
  const tinctures = signature ? tincturesOf(signature) : [];
  const place = placeOf(packTitle);
  const label = (i: number) => `Clue ${i + 1} · ${['Colour field', 'Proportions', 'Tinctures', 'Place', 'The flag'][i]}`;

  return (
    <View style={{ gap: 10, width }}>
      {MYSTERY_CLUES.slice(0, shown).map((clue, i) => {
        if (clue === 'flag') return <QuizFlag key={clue} flag={flag} width={width} />;
        return (
          <View key={clue} style={[styles.clue, { backgroundColor: clue === 'field' ? tone.background : palette.card }]}>
            <Text style={[styles.clueLabel, { color: clue === 'field' ? (tone.text === 'white' ? '#FFFFFFCC' : `${ink}B3`) : palette.secondaryText }]}>
              {label(i)}
            </Text>
            {clue === 'field' && (
              <Text style={[styles.clueValue, { color: tone.text === 'white' ? '#FFFFFF' : ink }]}>Its main colour</Text>
            )}
            {clue === 'ratio' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {shape && (
                  <View style={{ width: 56, height: (56 * shape[1]) / shape[0], borderWidth: 2, borderColor: palette.text, borderRadius: 2 }} />
                )}
                <Text style={[styles.clueValue, { color: palette.text }]}>{shape ? flagRatio(shape[0], shape[1]) : 'Unknown'}</Text>
              </View>
            )}
            {clue === 'tinctures' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {tinctures.length === 0 && <Text style={[styles.clueValue, { color: palette.text }]}>No clear colours</Text>}
                {tinctures.map((t) => (
                  <View key={t.name} style={[styles.tincture, { borderColor: palette.separator }]}>
                    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: t.swatch, borderWidth: 1, borderColor: '#00000033' }} />
                    <Text style={{ fontFamily: Fonts.semibold, fontSize: 14, color: palette.text }}>{t.name}</Text>
                  </View>
                ))}
              </View>
            )}
            {clue === 'place' && (
              <Text style={[styles.clueValue, { color: palette.text }]}>
                {[place.kind, place.country].filter(Boolean).join(' · ') || packTitle}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** "80 points left" chip for Mystery Specimen. */
export function PointsChip({ clues }: { clues: number }) {
  const palette = usePalette();
  return (
    <View style={[styles.points, { backgroundColor: palette.ink }]}>
      <Text style={{ fontFamily: Fonts.monoBold, fontSize: 12, color: palette.onInk, letterSpacing: 0.6 }}>
        {MYSTERY_POINTS[clues - 1]} pts
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 18, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  clue: { borderRadius: 18, padding: 14, gap: 8 },
  clueLabel: { fontFamily: Fonts.semibold, fontSize: 13 },
  clueValue: { fontFamily: Fonts.displayBold, fontSize: 20 },
  tincture: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  points: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});

/**
 * A number that counts up (or down) to its value: the depth on Favourites. Runs the tween
 * on the UI thread and hands whole numbers back to React. Jumps straight there with Reduce
 * Motion on.
 */
export function CountUp({ value, style, accessibilityLabel }: { value: number; style?: StyleProp<TextStyle>; accessibilityLabel?: string }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    progress.value = reduceMotion ? value : withTiming(value, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [value, reduceMotion, progress]);
  useAnimatedReaction(
    () => Math.round(progress.value),
    (now, previous) => {
      if (now !== previous) scheduleOnRN(setShown, now);
    },
  );
  return <Text style={style} accessibilityLabel={accessibilityLabel}>{shown}</Text>;
}
