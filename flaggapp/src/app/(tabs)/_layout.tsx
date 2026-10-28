import { NativeTabs } from 'expo-router/native-tabs';

import { Fonts, usePalette } from '@/theme';

export default function TabsLayout() {
  const palette = usePalette();
  return (
    <NativeTabs tintColor={palette.text} labelStyle={{ fontFamily: Fonts.semibold }}>
      <NativeTabs.Trigger name="(today)">
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'flag', selected: 'flag.fill' }} md="flag" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="atlas">
        <NativeTabs.Trigger.Label>Atlas</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'globe', selected: 'globe' }} md="public" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="spot">
        <NativeTabs.Trigger.Label>Spot</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'viewfinder', selected: 'viewfinder' }} md="center_focus_weak" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="shelf">
        <NativeTabs.Trigger.Label>Shelf</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }} md="grid_view" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="you">
        <NativeTabs.Trigger.Label>You</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
