import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { haptics } from '@/lib/haptics';
import { Fonts, usePalette } from '@/theme';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Each tab's label and icons (outline, and filled when active). */
const TABS: Record<string, { label: string; icon: string; active: string }> = {
  '(today)': { label: 'Today', icon: 'flagOutline', active: 'flag' },
  learn: { label: 'Learn', icon: 'book', active: 'learn' },
  atlas: { label: 'Atlas', icon: 'globeOutline', active: 'globeOutline' },
  shelf: { label: 'Favourites', icon: 'heart', active: 'heartFill' },
};

/** The tab bar: white, with an Or pill behind the active tab's icon. */
function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const palette = usePalette();
  return (
    <View style={[styles.bar, { backgroundColor: palette.card, borderTopColor: palette.separator, paddingBottom: Math.max(insets.bottom, 10) }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            onPress={() => {
              if (!focused) haptics.select();
              navigateToTab(route.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            style={styles.item}>
            <View style={[styles.pill, focused && { backgroundColor: palette.tintFill }]}>
              <Icon name={focused ? tab.active : tab.icon} size={21} color={focused ? palette.onTint : palette.secondaryText} />
            </View>
            <Text style={[styles.label, { color: focused ? palette.text : palette.secondaryText, fontFamily: focused ? Fonts.bold : Fonts.medium }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="(today)" />
      <Tabs.Screen name="learn" />
      <Tabs.Screen name="atlas" />
      <Tabs.Screen name="shelf" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', gap: 4 },
  pill: { width: 60, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12 },
});
