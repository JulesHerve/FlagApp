import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { Fonts, Tinctures, usePalette } from '@/theme';

/**
 * The Niche Standard mark: a flag under a magnifying glass. Drawn on a 100 × 100 grid; the
 * app icon (tools/make_icons.mjs) uses the same shapes.
 */
export function BrandMark({ size = 32, ink, ring = Tinctures.gules, lens = 'none' }: { size?: number; ink?: string; ring?: string; lens?: string }) {
  const palette = usePalette();
  const flag = ink ?? palette.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Line x1={62} y1={62} x2={82.5} y2={82.5} stroke={ring} strokeWidth={9} strokeLinecap="round" />
      <Circle cx={41} cy={41} r={29} stroke={ring} strokeWidth={8} fill={lens} />
      <Rect x={25.5} y={21} width={4} height={41} rx={2} fill={flag} />
      <Path d="M29.5 23.5H57.5L50 33.5L57.5 43.5H29.5Z" fill={flag} />
    </Svg>
  );
}

/** Mark and name side by side: "niche standard". */
export function BrandLockup({ size = 28, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  const palette = usePalette();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }, style]} accessible accessibilityRole="header" accessibilityLabel="Niche Standard">
      <BrandMark size={size} />
      <Text style={{ fontFamily: Fonts.displayBold, fontSize: size * 0.55, color: palette.text, letterSpacing: -0.3 }}>niche standard</Text>
    </View>
  );
}
