import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { FlagSource } from '@/data/types';
import { flagShape, flagTone } from '@/data/directory';
import { t } from '@/i18n';
import { HUNT_TILES, type GameMode } from '@/lib/quiz';
import { Fonts, SWATCHES, usePalette, type Swatch } from '@/theme';

import { FramedFlag } from './ColourField';
import { FlagImage } from './FlagImage';
import { Icon } from './Icon';

/** Each game mode's colour, for its icon tile. */
export const MODE_COLOURS: Record<GameMode, Swatch> = {
  flagToName: SWATCHES[0],
  nameToFlag: SWATCHES[1],
  typeName: SWATCHES[2],
  hunt: SWATCHES[0],
  findOnMap: SWATCHES[1],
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
      accessibilityLabel={correct ? t('Right') : t('Wrong')}>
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
 * Flag Hunt: the flag on its colour field, under a 3 × 2 grid of covers. The first `shown`
 * tiles in `order` are turned over; the rest stay covered, numbered in the order they'll go.
 */
export function HuntBoard({ flag, order, shown, width }: { flag: FlagSource; order: number[]; shown: number; width: number }) {
  const palette = usePalette();
  const tone = flagTone(flag.asset);
  const shape = flag.asset ? flagShape(flag.asset) : undefined;
  const aspect = shape ? shape[1] / shape[0] : 2 / 3;
  const imageWidth = Math.min(width - 48, (width * 0.62) / aspect);
  const imageHeight = imageWidth * aspect;
  const tileW = imageWidth / 3;
  const tileH = imageHeight / 2;
  const open = new Set(order.slice(0, shown));
  return (
    <View style={[styles.field, { width, height: imageHeight + 48, backgroundColor: tone.background }]}>
      <View style={styles.huntFrame} accessible accessibilityLabel={t('{shown} of {total} tiles showing', { shown, total: HUNT_TILES })}>
        <FlagImage flag={flag} width={imageWidth} height={imageHeight} cornerRadius={0} />
        {Array.from({ length: HUNT_TILES }, (_, tile) => (open.has(tile) ? null : (
          <View
            key={tile}
            style={[styles.cover, {
              left: (tile % 3) * tileW, top: Math.floor(tile / 3) * tileH, width: tileW, height: tileH,
              backgroundColor: palette.fill, borderColor: palette.card,
            }]}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: palette.tertiaryText }}>{order.indexOf(tile) + 1}</Text>
          </View>
        )))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 18, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  huntFrame: {
    backgroundColor: '#FFFFFF', padding: 2,
    shadowColor: '#000000', shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 6,
  },
  cover: { position: 'absolute', marginLeft: 2, marginTop: 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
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
