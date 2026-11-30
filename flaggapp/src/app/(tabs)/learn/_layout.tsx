import { Stack } from 'expo-router';

import { tabRootOptions, useStackOptions } from '@/components/navigation';

export default function LearnLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={tabRootOptions('Learn')} />
    </Stack>
  );
}
