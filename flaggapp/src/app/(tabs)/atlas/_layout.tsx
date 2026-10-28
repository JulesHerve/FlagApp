import { Stack } from 'expo-router';

import { useStackOptions } from '@/components/navigation';

export default function AtlasLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: 'Atlas', headerLargeTitle: true }} />
    </Stack>
  );
}
