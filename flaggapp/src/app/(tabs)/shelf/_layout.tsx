import { Stack } from 'expo-router';

import { keyedByLanguage } from '@/components/KeyedByLanguage';
import { tabRootOptions, useStackOptions } from '@/components/navigation';
import { useT } from '@/i18n';

export default function ShelfLayout() {
  const t = useT();
  return (
    <Stack screenOptions={useStackOptions()} screenLayout={keyedByLanguage}>
      <Stack.Screen name="index" options={tabRootOptions(t('Favourites'))} />
    </Stack>
  );
}
