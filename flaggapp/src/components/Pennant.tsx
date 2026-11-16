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
export function Pennant({ icon, color, tint, earned, progress, width = 60 }: {
  icon: string;
  color: string;
  tint: string;
  earned: boolean;
  /** 0–1, for achievements not earned yet. */
  progress: number;
  width?: number;
}) {
  const palette = usePalette();
  const height = width * 1.3;
  const notch = height * 0.22;
  const shape = `M1 1H${width - 1}V${height - 1}L${width / 2} ${height - notch}L1 ${height - 1}Z`;
  const fillHeight = (height - 2) * Math.max(0, Math.min(1, progress));
  const id = `pennant-${icon}-${Math.round(progress * 100)}-${earned ? 1 : 0}`;
  return (
    <View style={{ width, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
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
              <Rect x={0} y={height - fillHeight} width={width} height={fillHeight} fill={tint} />
            </G>
            <Path d={shape} fill="none" stroke={palette.tertiaryText} strokeWidth={1.2} strokeDasharray="4 3" />
          </G>
        )}
      </Svg>
      <View style={{ position: 'absolute', top: height * 0.22, left: 0, right: 0, alignItems: 'center' }}>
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
  /** Renders slot `index`; `tilt` is a rotation to give the pennant so it follows the rope. */
  children: (index: number, tilt: string) => React.ReactNode;
}) {
  const palette = usePalette();
  const post = 8;
  const span = width - post;
  // Rope height at x (0 at the posts, `sag` in the middle).
  const ropeY = (x: number) => 4 + sag * 4 * (x / span) * (1 - x / span);
  const slope = (x: number) => (sag * 4 * (1 - (2 * x) / span)) / span;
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
          const angle = (Math.atan(slope(centre)) * 180) / Math.PI;
          return (
            <View key={index} style={{ width: itemWidth, marginTop: ropeY(centre) - 1, alignItems: 'center' }}>
              {children(index, `${(angle * 0.6).toFixed(1)}deg`)}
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
