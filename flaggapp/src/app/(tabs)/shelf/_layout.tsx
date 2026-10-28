import { Stack } from 'expo-router';

import { useStackOptions } from '@/components/navigation';

export default function ShelfLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: 'Shelf', headerLargeTitle: true }} />
      <Stack.Screen name="dex/[id]" options={{ title: '' }} />
      <Stack.Screen name="catch/[id]" options={{ title: '' }} />
    </Stack>
  );
}
