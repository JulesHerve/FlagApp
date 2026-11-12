import { Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { Fonts, Tinctures, usePalette } from '@/theme';

import { Icon } from './Icon';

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
          <Path d={shape} fill={color} stroke={Tinctures.sable} strokeWidth={2} />
        ) : (
          <G>
            <Path d={shape} fill="#FFFFFF" />
            <G clipPath={`url(#${id})`}>
              <Rect x={0} y={height - fillHeight} width={width} height={fillHeight} fill={tint} />
            </G>
            <Path d={shape} fill="none" stroke={palette.tertiaryText} strokeWidth={1.2} strokeDasharray="4 3" />
          </G>
        )}
      </Svg>
      <View style={{ position: 'absolute', top: height * 0.22, left: 0, right: 0, alignItems: 'center' }}>
        <Icon name={icon} size={width * 0.38} color={earned ? Tinctures.sable : palette.secondaryText} />
      </View>
    </View>
  );
}

/** A row of pennants hanging from a rope between two posts. */
export function PennantLine({ children, width }: { children: React.ReactNode; width: number }) {
  const palette = usePalette();
  return (
    <View style={{ width }}>
      <View style={{ height: 2, backgroundColor: palette.text, marginHorizontal: 4, borderRadius: 1 }} />
      <View style={{ position: 'absolute', left: 0, top: -3, width: 8, height: 8, borderRadius: 4, backgroundColor: palette.text }} />
      <View style={{ position: 'absolute', right: 0, top: -3, width: 8, height: 8, borderRadius: 4, backgroundColor: palette.text }} />
      <View style={{ flexDirection: 'row', paddingHorizontal: 10 }}>{children}</View>
    </View>
  );
}

/** Title and date (or progress) under a pennant. */
export function PennantCaption({ title, caption, width }: { title: string; caption: string; width: number }) {
  const palette = usePalette();
  return (
    <View style={{ width, alignItems: 'center', gap: 2, marginTop: 6 }}>
      <Text style={{ fontFamily: Fonts.semibold, fontSize: 12, color: palette.text, textAlign: 'center' }} numberOfLines={2}>{title}</Text>
      <Text style={{ fontFamily: Fonts.mono, fontSize: 10, color: palette.secondaryText, textAlign: 'center' }}>{caption}</Text>
    </View>
  );
}
