import { Stack } from 'expo-router';

import { useStackOptions } from '@/components/navigation';

export default function YouLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: 'You', headerLargeTitle: true }} />
      <Stack.Screen name="favourites" options={{ title: 'Favourites' }} />
      <Stack.Screen name="account" options={{ title: 'Account & settings' }} />
      <Stack.Screen name="credits" options={{ title: 'Data sources' }} />
    </Stack>
  );
}
