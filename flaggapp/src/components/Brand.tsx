import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { MARK_H, MARK_W, markSvg } from '@/lib/mark';
import { Fonts, Tinctures, usePalette } from '@/theme';

/** The mark as a whole SVG document, in a box `width` × `height` (mark units) around it. */
function markDocument(flagColour: string, ringColour: string, width: number, height: number, background?: string) {
  const tile = background ? `<rect x="${-width / 2}" y="${-height / 2}" width="${width}" height="${height}" rx="${width * 0.23}" fill="${background}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-width / 2} ${-height / 2} ${width} ${height}">${tile}${markSvg(flagColour, ringColour)}</svg>`;
}

const FLAG = markDocument(Tinctures.or, Tinctures.sable, MARK_W, MARK_H);
const FLAG_INVERSE = markDocument(Tinctures.sable, Tinctures.or, MARK_W, MARK_H);
// On the tile the flag is 78% of the tile wide, as on the app icon.
const TILE = markDocument(Tinctures.or, Tinctures.sable, MARK_W / 0.78, MARK_W / 0.78, Tinctures.sable);

/**
 * The Flag Hunter mark (src/lib/mark.ts): a flying flag in Or with the woven rings of the
 * International Flag of Planet Earth in Sable. `inverse` swaps the colours, for use on Or.
 * `tile` puts it on a rounded Sable square, like the app icon (tools/make_icons.mjs draws the
 * same shapes).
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
  const xml = tile ? TILE : inverse ? FLAG_INVERSE : FLAG;
  const height = tile ? size : (size * MARK_H) / MARK_W;
  return (
    <View style={{ width: size, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SvgXml xml={xml} width={size} height={height} />
    </View>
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
