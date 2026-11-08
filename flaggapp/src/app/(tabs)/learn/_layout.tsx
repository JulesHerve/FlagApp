import { Stack } from 'expo-router';

import { useStackOptions } from '@/components/navigation';

export default function LearnLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: 'Learn', headerLargeTitle: true }} />
    </Stack>
  );
}
