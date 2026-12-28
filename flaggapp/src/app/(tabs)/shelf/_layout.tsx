import { Stack } from 'expo-router';

import { KeyedByLanguage } from '@/components/KeyedByLanguage';
import { tabRootOptions, useStackOptions } from '@/components/navigation';
import { useT } from '@/i18n';

export default function ShelfLayout() {
  const t = useT();
  return (
    <Stack screenOptions={useStackOptions()} screenLayout={KeyedByLanguage}>
      <Stack.Screen name="index" options={tabRootOptions(t('Favourites'))} />
    </Stack>
  );
}
