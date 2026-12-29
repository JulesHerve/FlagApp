import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/theme';

import { Display, Mono } from './Specimen';

/**
 * A tab's first screen: a yellow bar with the title and its buttons on one line, right under
 * the status bar, and the page scrolling below it.
 */
export function TabScreen({ title, eyebrow, right, below, children, ...scroll }: ScrollViewProps & {
  title: string;
  /** A small line above the title (the date, on Today). */
  eyebrow?: string;
  /** The buttons beside the title. */
  right?: ReactNode;
  /** Under the title, still in the bar (Learn's search box). */
  below?: ReactNode;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  return (
    // The page comes first, drawn below the bar: iOS looks for the scrolling view there, to
    // shrink the tab bar as you scroll and go to the top when you tap the tab again.
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <ScrollView style={styles.scroll} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" {...scroll}>
        {children}
      </ScrollView>
      <View style={[styles.bar, { backgroundColor: palette.bar, paddingTop: insets.top + 4 }]}>
        <View style={styles.row}>
          <View style={styles.titles}>
            {eyebrow ? <Mono style={{ color: palette.onBar }}>{eyebrow}</Mono> : null}
            <Display style={[styles.title, { color: palette.onBar }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.4}>{title}</Display>
          </View>
          {right}
        </View>
        {below}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'column-reverse' },
  scroll: { flex: 1 },
  bar: { paddingHorizontal: 16, paddingBottom: 10, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 53 },
  titles: { flex: 1 },
  title: { fontSize: 34, lineHeight: 38, letterSpacing: -1 },
});
