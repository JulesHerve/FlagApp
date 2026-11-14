import { NativeTabs } from 'expo-router/native-tabs';

import { Fonts, usePalette } from '@/theme';

export default function TabsLayout() {
  const palette = usePalette();
  return (
    <NativeTabs tintColor={palette.text} labelStyle={{ fontFamily: Fonts.semibold }}>
      {/* Today lays out its own safe area (see its page): left on, iOS would add the top inset a second time. */}
      <NativeTabs.Trigger name="(today)" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'flag', selected: 'flag.fill' }} md="flag" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="learn">
        <NativeTabs.Trigger.Label>Learn</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="school" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="atlas">
        <NativeTabs.Trigger.Label>Atlas</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'globe', selected: 'globe' }} md="public" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="shelf">
        <NativeTabs.Trigger.Label>Shelf</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }} md="grid_view" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
