import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Pressable, View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';

import { usePalette } from '@/theme';

import { Icon } from './Icon';

/** Whether this device draws Liquid Glass (iOS 26 and later). */
export const liquidGlass = isLiquidGlassAvailable();

/**
 * A control floating over content (map buttons, the quiz's top bar), in Liquid Glass where the
 * system has it, as Apple's Human Interface Guidelines suggest for the controls layer. Elsewhere
 * it's a plain view with `fallbackStyle` (the app's white, hairline-bordered look). Content
 * itself (cards, flags, answer buttons) never goes in glass.
 */
export function GlassSurface({ children, style, fallbackStyle, tintColor, interactive }: {
  children?: ReactNode;
  /** Shape and layout, shared by both looks (give it a borderRadius). */
  style?: StyleProp<ViewStyle>;
  /** Only when there's no Liquid Glass: background, border and shadow. */
  fallbackStyle?: StyleProp<ViewStyle>;
  /** Tints the glass, e.g. Or for a highlighted state. */
  tintColor?: ColorValue;
  /** Glass that reacts to touches (for buttons). */
  interactive?: boolean;
}) {
  if (liquidGlass) {
    return (
      <GlassView glassEffectStyle="regular" isInteractive={interactive} tintColor={tintColor} style={style}>
        {children}
      </GlassView>
    );
  }
  return <View style={[style, fallbackStyle]}>{children}</View>;
}

/** A round icon button (e.g. Share beside Add to favourites): Liquid Glass on iOS 26. */
export function GlassIconButton({ icon, label, onPress, size = 50, iconSize = 20 }: {
  icon: string;
  label: string;
  onPress: () => void;
  size?: number;
  iconSize?: number;
}) {
  const palette = usePalette();
  const round = { width: size, height: size, borderRadius: size / 2, alignItems: 'center' as const, justifyContent: 'center' as const };
  const button = (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [round, !liquidGlass && { borderWidth: 1, backgroundColor: palette.card, borderColor: palette.separator }, { opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={icon} size={iconSize} color={palette.text} />
    </Pressable>
  );
  return liquidGlass ? <GlassView glassEffectStyle="regular" isInteractive style={round}>{button}</GlassView> : button;
}
