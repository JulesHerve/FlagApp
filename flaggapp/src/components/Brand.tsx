import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { markPixels, pixelPath } from '@/lib/mark';
import { Fonts, Tinctures, usePalette } from '@/theme';

const GRID = 56;
const MARK_PATH = pixelPath(markPixels(GRID));

/**
 * The Niche Standard mark: the seven rings, in pixels (src/lib/mark.ts). Plain, or on an Or
 * tile like the app icon. The app icon (tools/make_icons.mjs) draws the same pixels.
 */
export function BrandMark({ size = 32, ink, tile, ring: _ring }: {
  size?: number;
  ink?: string;
  /** Draw on a rounded tile of this colour (Or for the app icon look). */
  tile?: string;
  /** Unused: kept so older call sites still compile. */
  ring?: string;
}) {
  const palette = usePalette();
  const colour = ink ?? (tile ? Tinctures.sable : palette.text);
  const pad = tile ? GRID * 0.14 : 0;
  const box = GRID + pad * 2;
  return (
    <Svg width={size} height={size} viewBox={`${-pad} ${-pad} ${box} ${box}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {tile ? <Rect x={-pad} y={-pad} width={box} height={box} rx={box * 0.23} fill={tile} /> : null}
      <Path d={MARK_PATH} fill={colour} />
    </Svg>
  );
}

/** Mark and name side by side: "Niche Standard". */
export function BrandLockup({ size = 28, ink, style }: { size?: number; ink?: string; style?: StyleProp<ViewStyle> }) {
  const palette = usePalette();
  const colour = ink ?? palette.text;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }, style]} accessible accessibilityRole="header" accessibilityLabel="Niche Standard">
      <BrandMark size={size} ink={colour} />
      <Text style={{ fontFamily: Fonts.bold, fontSize: size * 0.72, color: colour, letterSpacing: -0.5 }}>Niche Standard</Text>
    </View>
  );
}
