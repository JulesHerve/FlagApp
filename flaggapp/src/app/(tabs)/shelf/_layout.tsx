import { Stack } from 'expo-router';

import { tabRootOptions, useStackOptions } from '@/components/navigation';

export default function ShelfLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={tabRootOptions('Favourites')} />
    </Stack>
  );
}
