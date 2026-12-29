import { GlassView } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View,
  type ScrollViewProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';

import { haptics } from '@/lib/haptics';
import { Fonts, usePalette } from '@/theme';

import { liquidGlass } from './Glass';
import { Icon } from './Icon';

/** A scrolling page with the grouped-list background. */
export function Screen({ children, contentStyle, ...props }: ScrollViewProps & { contentStyle?: StyleProp<ViewStyle> }) {
  const palette = usePalette();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={[styles.screen, contentStyle]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      {...props}>
      {children}
    </ScrollView>
  );
}

/** A rounded group of rows with an optional header and footer, like an inset grouped list. */
export function Section({ header, footer, children, style, plain }: {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** No card background (for content that draws its own). */
  plain?: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      {header != null && (
        typeof header === 'string'
          ? <Text style={[styles.sectionHeader, { color: palette.secondaryText }]}>{header}</Text>
          : <View style={styles.sectionHeaderView}>{header}</View>
      )}
      <View style={[!plain && { backgroundColor: palette.card, borderRadius: 18, borderWidth: 1, borderColor: palette.separator, overflow: 'hidden' }, style]}>{children}</View>
      {footer != null && (
        typeof footer === 'string'
          ? <Text style={[styles.sectionFooter, { color: palette.secondaryText }]}>{footer}</Text>
          : <View style={styles.sectionFooterView}>{footer}</View>
      )}
    </View>
  );
}

export function Separator() {
  const palette = usePalette();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.separator, marginLeft: 16 }} />;
}

/** A tappable (or static) list row: icon, title and subtitle, then a trailing accessory. */
export function Row({ title, subtitle, icon, iconColor, leading, trailing, onPress, chevron, destructive, disabled, accessibilityLabel, children }: {
  title?: string;
  subtitle?: string;
  icon?: string;
  /** Shown in place of the icon, e.g. a coloured icon tile. */
  leading?: ReactNode;
  iconColor?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  children?: ReactNode;
}) {
  const palette = usePalette();
  const content = (
    <View style={styles.row}>
      {leading ? <View style={styles.rowIcon}>{leading}</View> : null}
      {!leading && icon && (iconColor || destructive ? (
        <View style={styles.rowTile}><Icon name={icon} size={20} color={iconColor ?? palette.danger} /></View>
      ) : (
        <View style={[styles.rowTile, { backgroundColor: palette.tintFill }]}><Icon name={icon} size={17} color={palette.onTint} /></View>
      ))}
      <View style={{ flex: 1 }}>
        {children ?? (
          <>
            {title != null && (
              <Text style={[styles.rowTitle, { color: destructive ? palette.danger : onPress && !chevron && !trailing ? palette.tint : palette.text }]}>
                {title}
              </Text>
            )}
            {subtitle != null && <Text style={[styles.rowSubtitle, { color: palette.secondaryText }]}>{subtitle}</Text>}
          </>
        )}
      </View>
      {trailing}
      {chevron && <Icon name="chevronRight" size={14} color={palette.tertiaryText} style={{ marginLeft: 8 }} />}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [{ opacity: disabled ? 0.4 : 1, backgroundColor: pressed ? palette.fill : 'transparent' }]}>
      {content}
    </Pressable>
  );
}

/** A label on the left and a value on the right. */
export function ValueRow({ label, value }: { label: string; value: string }) {
  const palette = usePalette();
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.rowTitle, { flex: 1, color: palette.text }]}>{label}</Text>
      <Text style={[styles.rowTitle, { color: palette.secondaryText }]}>{value}</Text>
    </View>
  );
}

export function ToggleRow({ title, subtitle, value, onValueChange, disabled }: {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.row, { opacity: disabled ? 0.5 : 1 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: palette.text }]}>{title}</Text>
        {subtitle && <Text style={[styles.rowSubtitle, { color: palette.secondaryText }]}>{subtitle}</Text>}
      </View>
      <Switch value={value} onValueChange={onValueChange} disabled={disabled} accessibilityLabel={title} />
    </View>
  );
}

export function Button({ title, onPress, kind = 'prominent', color, disabled, busy, icon, style, size = 'large' }: {
  title: string;
  onPress: () => void;
  kind?: 'prominent' | 'bordered' | 'plain';
  color?: string;
  disabled?: boolean;
  busy?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
  size?: 'large' | 'small';
}) {
  const palette = usePalette();
  // Prominent: Or with Sable text (or a given fill). Bordered: white with a hairline. Plain: text only.
  const fill = color == null || color === palette.tint || color === palette.tintFill ? palette.tintFill : color;
  const background = kind === 'prominent' ? fill : kind === 'bordered' ? palette.card : 'transparent';
  const foreground = kind === 'prominent'
    ? (fill === palette.tintFill ? palette.onTint : fill === palette.ink ? palette.onInk : '#FFFFFF')
    : color ?? palette.text;
  const content = busy ? (
    <ActivityIndicator color={foreground} />
  ) : (
    <View style={styles.buttonContent}>
      {icon && <Icon name={icon} size={size === 'small' ? 15 : 18} color={foreground} />}
      <Text style={[styles.buttonText, size === 'small' && { fontSize: 15 }, { color: foreground }]}>{title}</Text>
    </View>
  );
  if (liquidGlass && kind !== 'plain') {
    // iOS 26: a Liquid Glass button, tinted Or for the main action (the system's
    // glass and prominent-glass button styles).
    return (
      <GlassView
        glassEffectStyle="regular"
        isInteractive
        tintColor={kind === 'prominent' ? fill : undefined}
        style={[styles.button, size === 'small' && styles.buttonSmall, { padding: 0, paddingVertical: 0, paddingHorizontal: 0, opacity: disabled ? 0.4 : 1 }, style]}>
        <Pressable
          onPress={() => {
            haptics.tap();
            onPress();
          }}
          disabled={disabled || busy}
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ disabled: disabled || busy }}
          style={({ pressed }) => [styles.button, size === 'small' && styles.buttonSmall, { alignSelf: 'stretch', opacity: pressed ? 0.75 : 1 }]}>
          {content}
        </Pressable>
      </GlassView>
    );
  }
  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || busy }}
      style={({ pressed }) => [
        styles.button,
        size === 'small' && styles.buttonSmall,
        { backgroundColor: background, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        kind === 'bordered' && { borderWidth: 1, borderColor: palette.separator },
        style,
      ]}>
      {content}
    </Pressable>
  );
}

export function ProgressBar({ value, color, height = 4, style }: { value: number; color?: string; height?: number; style?: StyleProp<ViewStyle> }) {
  const palette = usePalette();
  const fraction = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      style={[{ height, borderRadius: height / 2, backgroundColor: palette.fill, overflow: 'hidden' }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}>
      <View style={{ width: `${fraction * 100}%`, height, backgroundColor: color ?? palette.tintFill }} />
    </View>
  );
}

export function SegmentedControl<T extends string | number>({ options, value, onChange, style }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.segmented, { backgroundColor: palette.fill }, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && { backgroundColor: palette.tintFill, shadowOpacity: 0.12 }]}>
            <Text style={{ color: selected ? palette.onTint : palette.text, fontFamily: selected ? Fonts.semibold : Fonts.body, fontSize: 14 }}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StatTile({ title, value, style }: { title: string; value: string; style?: StyleProp<ViewStyle> }) {
  const palette = usePalette();
  return (
    <View style={[styles.statTile, { backgroundColor: palette.card, borderColor: palette.separator }, style]} accessible accessibilityLabel={`${title}: ${value}`}>
      <Text style={[styles.statValue, { color: palette.text }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={{ color: palette.secondaryText, fontFamily: Fonts.semibold, fontSize: 12 }}>{title}</Text>
    </View>
  );
}

export function Caption({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const palette = usePalette();
  return <Text style={[{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 13 }, style]}>{children}</Text>;
}

export function EmptyState({ icon, title, message }: { icon: string; title: string; message: string }) {
  const palette = usePalette();
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={44} color={palette.tertiaryText} />
      <Text style={[styles.emptyTitle, { color: palette.text }]}>{title}</Text>
      <Text style={{ color: palette.secondaryText, textAlign: 'center', fontFamily: Fonts.body, fontSize: 15 }}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, paddingBottom: 48, gap: 4 },
  section: { marginBottom: 20 },
  sectionHeader: { fontFamily: Fonts.semibold, fontSize: 13, marginLeft: 4, marginBottom: 8 },
  sectionHeaderView: { marginHorizontal: 4, marginBottom: 6 },
  sectionFooter: { fontFamily: Fonts.body, fontSize: 13, marginHorizontal: 16, marginTop: 6 },
  sectionFooterView: { marginHorizontal: 16, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, minHeight: 48 },
  rowIcon: { marginRight: 12 },
  rowTile: { width: 32, height: 32, borderRadius: 10, marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: Fonts.body, fontSize: 16 },
  rowSubtitle: { fontFamily: Fonts.body, fontSize: 13, marginTop: 2 },
  button: { borderRadius: 999, paddingVertical: 15, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  buttonSmall: { paddingVertical: 8, paddingHorizontal: 14 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { fontFamily: Fonts.semibold, fontSize: 17 },
  segmented: { flexDirection: 'row', borderRadius: 999, padding: 3 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 999, shadowColor: '#000', shadowOpacity: 0, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  statTile: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 18, gap: 4, borderWidth: 1 },
  statValue: { fontFamily: Fonts.display, fontSize: 24, fontVariant: ['tabular-nums'] },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 60, paddingHorizontal: 24 },
  emptyTitle: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
});
