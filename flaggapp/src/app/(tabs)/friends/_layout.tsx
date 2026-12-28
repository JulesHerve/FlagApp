import { Stack } from 'expo-router';

import { KeyedByLanguage } from '@/components/KeyedByLanguage';
import { tabRootOptions, useStackOptions } from '@/components/navigation';
import { useT } from '@/i18n';

export default function FriendsLayout() {
  const t = useT();
  return (
    <Stack screenOptions={useStackOptions()} screenLayout={KeyedByLanguage}>
      <Stack.Screen name="index" options={tabRootOptions(t('Friends'))} />
      <Stack.Screen name="name" options={{ title: t('Display name') }} />
      <Stack.Screen name="[uid]" options={{ title: '' }} />
      <Stack.Screen name="league/[id]" options={{ title: '' }} />
    </Stack>
  );
}
