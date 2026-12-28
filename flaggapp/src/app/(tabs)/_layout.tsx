import { router, Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { msg, useT } from '@/i18n';
import { haptics } from '@/lib/haptics';
import { nativeChrome } from '@/lib/nativeChrome';
import { Fonts, usePalette } from '@/theme';

type TabListeners = Extract<ComponentProps<typeof NativeTabs.Trigger>['listeners'], (...args: never[]) => unknown>;
type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Each tab's label and icons (outline, and filled when active). */
const TABS: Record<string, { label: string; icon: string; active: string }> = {
  '(today)': { label: msg('Today'), icon: 'flagOutline', active: 'flag' },
  learn: { label: msg('Learn'), icon: 'book', active: 'learn' },
  atlas: { label: msg('Atlas'), icon: 'globeOutline', active: 'globeOutline' },
  shelf: { label: msg('Favourites'), icon: 'heart', active: 'heartFill' },
  friends: { label: msg('Friends'), icon: 'peopleOutline', active: 'people' },
};

/** Android and the web: a white tab bar, with an Or pill behind the active tab's icon. */
function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const t = useT();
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
            accessibilityLabel={t(tab.label)}
            style={styles.item}>
            <View style={[styles.pill, focused && { backgroundColor: palette.tintFill }]}>
              <Icon name={focused ? tab.active : tab.icon} size={21} color={focused ? palette.onTint : palette.secondaryText} />
            </View>
            <Text style={[styles.label, { color: focused ? palette.text : palette.secondaryText, fontFamily: focused ? Fonts.bold : Fonts.medium }]}>
              {t(tab.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * iOS: the system tab bar (UITabBarController). On iOS 26 and later it floats in Liquid Glass
 * and shrinks while you scroll down a page, as Apple's own apps do. Selected tabs take the
 * app's tint (Sable, or Or in dark mode) and labels stay in Bricolage.
 */
function NativeTabsLayout() {
  const t = useT();
  const palette = usePalette();
  /**
   * Tapping the tab you're on goes back one page at a time (a pack → its kind of flag → Learn),
   * instead of the system's jump straight to the first page. On the first page it scrolls to
   * the top, as usual.
   */
  const backOneStep: TabListeners = ({ navigation, route }) => ({
    tabPress: () => {
      const state = navigation.getState();
      const focused = state.routes[state.index]?.key === route.key;
      const depth = (route as { state?: { routes?: unknown[] } }).state?.routes?.length ?? 1;
      if (focused && depth > 1) router.back();
    },
  });
  return (
    <NativeTabs
      tintColor={palette.tint}
      minimizeBehavior="onScrollDown"
      labelStyle={{ fontFamily: Fonts.semibold, fontSize: 11 }}>
      <NativeTabs.Trigger name="(today)" disablePopToTop listeners={backOneStep}>
        <NativeTabs.Trigger.Icon sf={{ default: 'flag', selected: 'flag.fill' }} />
        <NativeTabs.Trigger.Label>{t('Today')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="learn" disablePopToTop listeners={backOneStep}>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} />
        <NativeTabs.Trigger.Label>{t('Learn')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="atlas" disablePopToTop listeners={backOneStep}>
        <NativeTabs.Trigger.Icon sf={{ default: 'globe.europe.africa', selected: 'globe.europe.africa.fill' }} />
        <NativeTabs.Trigger.Label>{t('Atlas')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="shelf" disablePopToTop listeners={backOneStep}>
        <NativeTabs.Trigger.Icon sf={{ default: 'heart', selected: 'heart.fill' }} />
        <NativeTabs.Trigger.Label>{t('Favourites')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="friends" disablePopToTop listeners={backOneStep}>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} />
        <NativeTabs.Trigger.Label>{t('Friends')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export default function TabsLayout() {
  if (nativeChrome) return <NativeTabsLayout />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="(today)" />
      <Tabs.Screen name="learn" />
      <Tabs.Screen name="atlas" />
      <Tabs.Screen name="shelf" />
      <Tabs.Screen name="friends" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', gap: 4 },
  pill: { width: 60, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12 },
});
