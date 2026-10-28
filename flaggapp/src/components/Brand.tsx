import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { Fonts, Tinctures, usePalette } from '@/theme';

/**
 * The Niche Standard mark: a flag under a magnifying glass. Drawn on a 100 × 100 grid; the
 * app icon (tools/make_icons.mjs) uses the same shapes.
 */
export function BrandMark({ size = 32, ink, ring = Tinctures.gules }: { size?: number; ink?: string; ring?: string }) {
  const palette = usePalette();
  const flag = ink ?? palette.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={42} cy={42} r={29} stroke={ring} strokeWidth={9} fill="none" />
      <Line x1={63} y1={63} x2={85} y2={85} stroke={ring} strokeWidth={11} strokeLinecap="round" />
      <Rect x={25} y={22} width={4.5} height={60} rx={2.25} fill={flag} />
      <Path d="M29.5 25H58L50.5 36.5L58 48H29.5Z" fill={flag} />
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
