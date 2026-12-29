import { router } from 'expo-router';

import { useT } from '@/i18n';

import { GlassIconButton } from './Glass';

/** The person button: straight to Account & settings. */
export function ProfileButton() {
  const t = useT();
  return <GlassIconButton icon="personOutline" label={t('Account & settings')} onPress={() => router.push('/you/account')} size={44} />;
}

/** Opens You: your streak, achievements and stats (on Today, beside the person button). */
export function StatsButton() {
  const t = useT();
  return <GlassIconButton icon="trophy" label={t('Your streak, achievements and stats')} onPress={() => router.push('/you')} size={44} iconSize={19} />;
}
