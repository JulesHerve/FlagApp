import { Stack } from 'expo-router';

import { tabRootOptions, useStackOptions } from '@/components/navigation';

export default function AtlasLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={tabRootOptions('Atlas')} />
    </Stack>
  );
}
