import { Image, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Fonts, usePalette } from '@/theme';

/**
 * The Flag Hunter mark: the brand artwork (assets/brand/flag-hunter-flag.svg), the flag of
 * Planet Earth on a 480 × 320 pixel grid in Or with Sable rings. tools/make_icons.mjs renders it
 * to these images, the same as the app icon.
 */
const MARK = require('../../assets/images/brand-mark.png');
const MARK_INVERSE = require('../../assets/images/brand-mark-inverse.png');
const TILE = require('../../assets/images/icon.png');
/** The artwork's box (the flag with its wave), width ÷ height. */
const MARK_RATIO = 840 / 592;

/**
 * The mark. `inverse` swaps the colours (a Sable flag with Or rings), for use on Or. `tile` puts
 * it on a rounded Sable square: the app icon.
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
  if (tile) {
    return (
      <Image
        source={TILE}
        style={{ width: size, height: size, borderRadius: size * 0.23 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }
  return (
    <Image
      source={inverse ? MARK_INVERSE : MARK}
      style={{ width: size, height: size / MARK_RATIO }}
      resizeMode="contain"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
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
