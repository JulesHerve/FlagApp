import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { t } from '@/i18n';
import { haptics } from '@/lib/haptics';
import { nextStop, sliceAt, WHEEL_SLICES, wheelNames } from '@/lib/nameWheel';
import { Fonts, Tinctures, usePalette } from '@/theme';

const SLICE = 360 / WHEEL_SLICES;
const SPIN_MS = 4200;
/** From the second spin on, new names go on once the wheel is a blur. */
const SWAP_MS = 350;

const COLOURS = [
  { fill: Tinctures.or, text: Tinctures.sable },
  { fill: Tinctures.sable, text: Tinctures.white },
  { fill: Tinctures.white, text: Tinctures.sable },
];

const tick = () => haptics.select();

/** A point on a circle around the wheel's middle, `degrees` clockwise from the pointer. */
const at = (centre: number, radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${centre + radius * Math.cos(angle)} ${centre + radius * Math.sin(angle)}`;
};

/**
 * Runs the wheel: `spin` turns it, and `landed` is the name it stopped on (null before the
 * first spin and while it's turning).
 */
export function useNameWheel(current?: string | null) {
  const reduceMotion = useReducedMotion();
  const [names, setNames] = useState(() => wheelNames(current));
  const [landed, setLanded] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const rotation = useSharedValue(0);
  const stop = useRef(0);
  const spun = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const land = (name: string) => {
    setSpinning(false);
    setLanded(name);
    haptics.success();
  };

  const spin = () => {
    if (spinning) return;
    const onWheel = spun.current ? wheelNames(landed ?? current) : names;
    stop.current = nextStop(stop.current);
    const winner = onWheel[sliceAt(stop.current)];
    setSpinning(true);
    setLanded(null);
    if (spun.current) {
      if (reduceMotion) setNames(onWheel);
      else timer.current = setTimeout(() => setNames(onWheel), SWAP_MS);
    }
    spun.current = true;
    // With Reduce Motion on, it goes straight to the name.
    rotation.value = withTiming(stop.current, { duration: SPIN_MS, easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished) scheduleOnRN(land, winner);
    });
  };

  return { names, landed, spinning, spin, rotation };
}

/** The wheel of approved names, with its pointer on the right. Tapping it spins it. */
export function NameWheel({ wheel, size }: { wheel: ReturnType<typeof useNameWheel>; size: number }) {
  const palette = usePalette();
  const { names, landed, spinning, spin, rotation } = wheel;
  const centre = size / 2;
  const rim = centre - 2;
  const hub = size * 0.1;
  const fontSize = size * 0.036;
  const turning = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value % 360}deg` }] }));
  // A tick as each name passes the pointer.
  useAnimatedReaction(() => Math.round(rotation.value / SLICE), (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(tick);
  });

  return (
    <Pressable
      onPress={spin}
      disabled={spinning}
      accessibilityRole="button"
      accessibilityLabel={landed ? t('Name wheel, stopped on {landed}', { landed }) : t('Name wheel')}
      accessibilityHint={t('Spins the wheel to choose a name')}
      accessibilityState={{ busy: spinning }}
      style={{ width: size, height: size, alignSelf: 'center' }}>
      <Animated.View style={[{ width: size, height: size }, turning]}>
        <Svg width={size} height={size}>
          {names.map((name, i) => {
            const colour = COLOURS[i % COLOURS.length];
            const middle = i * SLICE;
            const [first, second] = name.split(' ');
            const text = { x: rim - size * 0.07, fontSize, fontFamily: Fonts.bold, fill: colour.text, textAnchor: 'end' as const };
            return (
              <G key={i}>
                <Path
                  d={`M${centre} ${centre}L${at(centre, rim, middle - SLICE / 2)}A${rim} ${rim} 0 0 1 ${at(centre, rim, middle + SLICE / 2)}Z`}
                  fill={colour.fill}
                />
                <G transform={`rotate(${middle} ${centre} ${centre}) translate(${centre} ${centre})`}>
                  <SvgText {...text} y={-fontSize * 0.2}>{first}</SvgText>
                  <SvgText {...text} y={fontSize * 0.95}>{second}</SvgText>
                </G>
              </G>
            );
          })}
          <Circle cx={centre} cy={centre} r={rim} fill="none" stroke={palette.text} strokeWidth={3} />
          <Circle cx={centre} cy={centre} r={hub} fill={Tinctures.white} stroke={Tinctures.sable} strokeWidth={3} />
          <Circle cx={centre} cy={centre} r={hub * 0.4} fill={Tinctures.or} stroke={Tinctures.sable} strokeWidth={2} />
        </Svg>
      </Animated.View>
      <View style={styles.pointer} pointerEvents="none">
        <Svg width={30} height={30}>
          <Path d="M2 15L28 3V27Z" fill={Tinctures.or} stroke={palette.text} strokeWidth={2.5} strokeLinejoin="round" />
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pointer: { position: 'absolute', right: -14, top: '50%', marginTop: -15 },
});
