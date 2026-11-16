import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { FLAG_H, FLAG_W, flagMarkPixels, pixelPath } from '@/lib/mark';
import { Fonts, Tinctures, usePalette } from '@/theme';

const PIXELS = flagMarkPixels();
const FLAG_PATH = pixelPath(PIXELS.flag);
const RINGS_PATH = pixelPath(PIXELS.rings);

/**
 * The Flag Hunter mark: the pixel flag (src/lib/mark.ts), Or with Sable rings. `inverse`
 * swaps them, for use on Or. `tile` puts it on a rounded Sable square, like the app icon.
 * The app icon (tools/make_icons.mjs) draws the same pixels.
 */
export function BrandMark({ size = 32, inverse, tile }: {
  /** Width of the flag (or of the tile). */
  size?: number;
  inverse?: boolean;
  tile?: boolean;
  /** Older props, ignored. */
  ink?: string;
  ring?: string;
}) {
  const flagColour = inverse ? Tinctures.sable : Tinctures.or;
  const ringColour = inverse ? Tinctures.or : Tinctures.sable;
  if (tile) {
    const pad = 10;
    const box = FLAG_W + pad * 2;
    return (
      <Svg width={size} height={size} viewBox={`${-pad} ${(FLAG_H - box) / 2} ${box} ${box}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Rect x={-pad} y={(FLAG_H - box) / 2} width={box} height={box} rx={box * 0.23} fill={Tinctures.sable} />
        <Path d={FLAG_PATH} fill={Tinctures.or} />
        <Path d={RINGS_PATH} fill={Tinctures.sable} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={(size * FLAG_H) / FLAG_W} viewBox={`0 0 ${FLAG_W} ${FLAG_H}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={FLAG_PATH} fill={flagColour} />
      <Path d={RINGS_PATH} fill={ringColour} />
    </Svg>
  );
}

/** Mark and name side by side: "Flag Hunter". */
export function BrandLockup({ size = 28, ink, inverse, style }: { size?: number; ink?: string; inverse?: boolean; style?: StyleProp<ViewStyle> }) {
  const palette = usePalette();
  const colour = ink ?? palette.text;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: size * 0.32 }, style]} accessible accessibilityRole="header" accessibilityLabel="Flag Hunter">
      <BrandMark size={size * 1.25} inverse={inverse} />
      <Text style={{ fontFamily: Fonts.bold, fontSize: size * 0.72, color: colour, letterSpacing: -0.5 }}>Flag Hunter</Text>
    </View>
  );
}
