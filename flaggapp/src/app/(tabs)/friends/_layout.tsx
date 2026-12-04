import { Stack } from 'expo-router';

import { tabRootOptions, useStackOptions } from '@/components/navigation';

export default function FriendsLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={tabRootOptions('Friends')} />
      <Stack.Screen name="name" options={{ title: 'Display name' }} />
      <Stack.Screen name="[uid]" options={{ title: '' }} />
      <Stack.Screen name="league/[id]" options={{ title: '' }} />
    </Stack>
  );
}
