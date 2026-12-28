import { Stack } from 'expo-router';

import { KeyedByLanguage } from '@/components/KeyedByLanguage';
import { tabRootOptions, useStackOptions } from '@/components/navigation';
import { useT } from '@/i18n';

export default function TodayLayout() {
  const t = useT();
  return (
    <Stack screenOptions={useStackOptions()} screenLayout={KeyedByLanguage}>
      <Stack.Screen name="index" options={tabRootOptions(t('Today'))} />
    </Stack>
  );
}
