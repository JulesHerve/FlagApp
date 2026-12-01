import { Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { Fonts, Tinctures, usePalette } from '@/theme';

import { Icon } from './Icon';

/** The icon colour on an earned pennant: Sable on Or, Or on Sable, white on grey. */
export function iconOn(color: string): string {
  const c = color.toUpperCase();
  if (c === '#FFD21E' || c === '#FFFFFF' || c === '#D6D2CC') return Tinctures.sable;
  if (c === '#141312') return Tinctures.or;
  return '#FFFFFF';
}

/**
 * An achievement as a swallowtail pennant. Earned: filled with its group's colour and an
 * ink outline. Not yet: white with a dashed edge, and its colour rising from the bottom
 * as you get closer.
 */
export function Pennant({ icon, color, tint, earned, progress, width = 60, rope }: {
  icon: string;
  color: string;
  tint: string;
  earned: boolean;
  /** 0–1, for achievements not earned yet. */
  progress: number;
  width?: number;
  /**
   * Hanging on bunting: the rope's height at `dx` from the pennant's middle, relative to the
   * middle. The top edge follows the rope's curve, and each side hangs straight down from it.
   */
  rope?: (dx: number) => number;
}) {
  const palette = usePalette();
  const height = width * 1.3;
  const notch = height * 0.22;
  // The rope at the left edge, the middle and the right edge; the pennant hangs from it.
  const left = rope ? rope(-width / 2 + 1) : 0;
  const right = rope ? rope(width / 2 - 1) : 0;
  const lift = Math.max(0, -Math.min(left, right, 0));
  const drop = Math.max(left, right, 0);
  const top = (y: number) => 1 + lift + y;
  // A parabola through the three points: its control point, for the top edge.
  const control = top(0) * 2 - (top(left) + top(right)) / 2;
  const bottom = (y: number) => top(y) + height - 2;
  const shape = `M1 ${top(left)}Q${width / 2} ${control} ${width - 1} ${top(right)}`
    + `V${bottom(right)}L${width / 2} ${bottom(0) - notch + 1}L1 ${bottom(left)}Z`;
  const totalHeight = height + lift + drop;
  const fillHeight = (height - 2) * Math.max(0, Math.min(1, progress));
  const id = `pennant-${icon}-${Math.round(progress * 100)}-${earned ? 1 : 0}`;
  return (
    <View style={{ width, height: totalHeight, marginTop: -lift }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={totalHeight}>
        <Defs>
          <ClipPath id={id}>
            <Path d={shape} />
          </ClipPath>
        </Defs>
        {earned ? (
          <Path d={shape} fill={color} stroke={Tinctures.sable} strokeWidth={1.5} />
        ) : (
          <G>
            <Path d={shape} fill={palette.card} />
            <G clipPath={`url(#${id})`}>
              <Rect x={0} y={totalHeight - drop - fillHeight} width={width} height={fillHeight + drop} fill={tint} />
            </G>
            <Path d={shape} fill="none" stroke={palette.tertiaryText} strokeWidth={1.2} strokeDasharray="4 3" />
          </G>
        )}
      </Svg>
      {/* The hem: the cloth folded over the rope. */}
      <Svg width={width} height={totalHeight} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
        <Path d={`M1 ${top(left)}Q${width / 2} ${control} ${width - 1} ${top(right)}`} stroke={Tinctures.sable} strokeOpacity={earned ? 0.35 : 0.2} strokeWidth={4} fill="none" />
      </Svg>
      <View style={{ position: 'absolute', top: lift + height * 0.22, left: 0, right: 0, alignItems: 'center' }}>
        <Icon name={icon} size={width * 0.38} color={earned ? iconOn(color) : palette.secondaryText} />
      </View>
    </View>
  );
}

/**
 * Bunting: pennants hanging from a rope that sags a little between two posts. Each item is
 * placed where the rope is, and tilted to follow it.
 */
export function Bunting({ width, itemWidth, count, sag = 14, children }: {
  width: number;
  itemWidth: number;
  count: number;
  sag?: number;
  /**
   * Renders slot `index`, hung at the rope. `rope(dx)` is the rope's height `dx` from the
   * slot's middle, relative to the middle: pass it to Pennant so its top follows the rope.
   */
  children: (index: number, rope: (dx: number) => number) => React.ReactNode;
}) {
  const palette = usePalette();
  const post = 8;
  const span = width - post;
  // Rope height at x (0 at the posts, `sag` in the middle).
  const ropeY = (x: number) => 4 + sag * 4 * (x / span) * (1 - x / span);
  const slots = 4;
  const gap = (span - slots * itemWidth) / (slots + 1);
  return (
    <View style={{ width }}>
      <Svg width={width} height={sag + 10} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Path d={`M${post / 2} 4Q${width / 2} ${4 + sag * 2} ${width - post / 2} 4`} stroke={palette.text} strokeWidth={2} fill="none" />
        <Rect x={0} y={0} width={post} height={post} rx={post / 2} fill={palette.text} />
        <Rect x={width - post} y={0} width={post} height={post} rx={post / 2} fill={palette.text} />
      </Svg>
      <View style={{ flexDirection: 'row', paddingLeft: post / 2 + gap, gap }}>
        {Array.from({ length: count }, (_, index) => {
          const centre = gap + index * (itemWidth + gap) + itemWidth / 2;
          const rope = (dx: number) => ropeY(centre + dx) - ropeY(centre);
          return (
            <View key={index} style={{ width: itemWidth, marginTop: ropeY(centre) - 1, alignItems: 'center' }}>
              {children(index, rope)}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Title and date (or progress) under a pennant. */
export function PennantCaption({ title, caption, width }: { title: string; caption: string; width: number }) {
  const palette = usePalette();
  return (
    <View style={{ width: width + 14, marginHorizontal: -7, alignItems: 'center', gap: 2, marginTop: 6 }}>
      <Text
        style={{ fontFamily: Fonts.semibold, fontSize: 11.5, color: palette.text, textAlign: 'center' }}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.8}>
        {title}
      </Text>
      <Text style={{ fontFamily: Fonts.mono, fontSize: 11, color: palette.secondaryText, textAlign: 'center' }}>{caption}</Text>
    </View>
  );
}
