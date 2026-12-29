import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { confirmAction, showMessage } from '@/services/dialogs';
import { Icon } from '@/components/Icon';
import { SignInSection } from '@/components/SignInSection';
import { Button, Row, Screen, Section, SegmentedControl, Separator, ToggleRow } from '@/components/ui';
import { LANGUAGES, language, locale, t } from '@/i18n';
import { AppLinks } from '@/lib/links';
import { clearAuthError, deleteAccount, signOut, useAuth } from '@/services/auth';
import { remindersSupported, requestReminderPermission, rescheduleReminders, skippedToday } from '@/services/reminders';
import { syncNow, useSyncStatus } from '@/services/sync';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

export default function AccountScreen() {
  const isConfigured = useAuth((s) => s.isConfigured);
  const account = useAuth((s) => s.account);
  const errorMessage = useAuth((s) => s.errorMessage);
  const isBusy = useAuth((s) => s.isBusy);
  const palette = usePalette();

  useEffect(() => {
    // Without an account, SignInSection shows them.
    if (errorMessage && account) {
      showMessage(t('Something went wrong'), errorMessage);
      clearAuthError();
    }
  }, [errorMessage, account]);

  return (
    <Screen>
      {account ? (
        <Section header={t('Account')}>
          <Row icon="person" title={account.displayName ?? account.email ?? t('Signed in')} subtitle={account.displayName ? account.email ?? undefined : undefined} />
          <Separator />
          <SyncRow />
          <Separator />
          <Row title={t('Sign out')} onPress={() => void signOut()} disabled={isBusy} />
          <Separator />
          <Row
            title={t('Delete account')}
            destructive
            disabled={isBusy}
            onPress={async () => {
              const confirmed = await confirmAction(
                t('Delete your account?'),
                t('This permanently deletes your account and the progress synced to it. Progress on this device is kept.'),
                t('Delete account'),
              );
              if (confirmed) void deleteAccount();
            }}
          />
        </Section>
      ) : isConfigured ? (
        // Signed in, but Firebase is still checking.
        <Section header={t('Account')}>
          <ActivityIndicator style={{ padding: 16 }} color={palette.secondaryText} />
        </Section>
      ) : (
        <SignInSection />
      )}

      <LanguageSection />
      <AppearanceSection />
      <ReminderSection />

      <Section header={t('About')}>
        <Row title={t('Data sources & licences')} chevron onPress={() => router.push('/you/credits')} />
        <Separator />
        <Row title={t('Privacy Policy')} onPress={() => void WebBrowser.openBrowserAsync(AppLinks.privacyPolicy)} />
        <Separator />
        <Row title={t('Terms of Use')} onPress={() => void WebBrowser.openBrowserAsync(AppLinks.termsOfUse)} />
        <Separator />
        <Row title={t('Support')} onPress={() => void WebBrowser.openBrowserAsync(AppLinks.support)} />
      </Section>
    </Screen>
  );
}

function SyncRow() {
  const palette = usePalette();
  const status = useSyncStatus((s) => s.status);
  const label = status.kind === 'syncing'
    ? t('Syncing…')
    : status.kind === 'synced'
      ? t('Synced {time}', { time: new Date(status.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) })
      : status.kind === 'failed'
        ? t('Sync failed: {message}', { message: status.message })
        : t('Not syncing');
  return (
    <Row
      icon="history"
      title={t('Sync now')}
      subtitle={label}
      iconColor={status.kind === 'failed' ? palette.danger : undefined}
      onPress={() => void syncNow()}
    />
  );
}

/** The language the app is in, opening the list to change it. */
function LanguageSection() {
  const palette = usePalette();
  const title = LANGUAGES.find(({ id }) => id === language())?.title;
  return (
    <Section>
      <Row
        icon="globe"
        title={t('Language')}
        trailing={<Text style={{ color: palette.secondaryText, fontSize: 17 }}>{title}</Text>}
        chevron
        accessibilityLabel={`${t('Language')}, ${title}`}
        onPress={() => router.push('/you/language')}
      />
    </Section>
  );
}

/** System, Light or Dark. */
function AppearanceSection() {
  const appearance = useAppStore((s) => s.appearance) ?? 'system';
  const setAppearance = useAppStore((s) => s.setAppearance);
  return (
    <Section header={t('Appearance')}>
      <View style={{ padding: 12 }}>
        <SegmentedControl
          options={[
            { value: 'system', label: t('System') },
            { value: 'light', label: t('Light') },
            { value: 'dark', label: t('Dark') },
          ]}
          value={appearance}
          onChange={setAppearance}
        />
      </View>
    </Section>
  );
}

function ReminderSection() {
  const palette = usePalette();
  const reminder = useAppStore((s) => s.reminder);
  const setReminder = useAppStore((s) => s.setReminder);
  if (!remindersSupported) return null;

  const update = async (changes: Partial<typeof reminder>) => {
    if (changes.enabled && !(await requestReminderPermission())) {
      showMessage(t('Notifications are off'), t('Allow notifications for Flag Hunter in Settings to get a daily reminder.'));
      return;
    }
    setReminder(changes);
    try {
      await rescheduleReminders();
    } catch (error) {
      showMessage(t('Couldn\'t set the reminder'), error instanceof Error ? error.message : String(error));
    }
  };

  const time = new Date(2000, 0, 1, reminder.hour, reminder.minute).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
  const shift = (minutes: number) => {
    const total = (reminder.hour * 60 + reminder.minute + minutes + 24 * 60) % (24 * 60);
    void update({ hour: Math.floor(total / 60), minute: total % 60 });
  };

  return (
    <Section
      header={t('Reminders')}
      footer={reminder.enabled && skippedToday()
        ? t('You\'ve practised today, so the next reminder comes tomorrow.')
        : t('A nudge to play the daily challenge. Skipped on days you\'ve already practised.')}>
      <ToggleRow title={t('Daily reminder')} value={reminder.enabled} onValueChange={(enabled) => void update({ enabled })} />
      {reminder.enabled && (
        <>
          <Separator />
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8 }}>
            <Icon name="bell" size={18} color={palette.tint} />
            <Text style={{ color: palette.text, fontSize: 17, flex: 1 }}>{t('Time')}</Text>
            <Button title="−" kind="bordered" size="small" onPress={() => shift(-15)} />
            <Text style={{ color: palette.text, fontSize: 17, minWidth: 76, textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityLabel={t('Reminder time {time}', { time })}>
              {time}
            </Text>
            <Button title="+" kind="bordered" size="small" onPress={() => shift(15)} />
          </View>
        </>
      )}
    </Section>
  );
}
