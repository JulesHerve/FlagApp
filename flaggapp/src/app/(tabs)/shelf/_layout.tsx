import { Stack } from 'expo-router';

import { useStackOptions } from '@/components/navigation';

export default function ShelfLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: 'Favourites', headerShown: false }} />
    </Stack>
  );
}
