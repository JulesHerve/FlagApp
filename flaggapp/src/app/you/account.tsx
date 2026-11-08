import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { confirmAction, showMessage } from '@/services/dialogs';
import { Icon } from '@/components/Icon';
import { SignInSection } from '@/components/SignInSection';
import { Button, Row, Screen, Section, Separator, ToggleRow } from '@/components/ui';
import { AppLinks } from '@/lib/links';
import { NICHE_INFO, NICHE_LEVELS, NicheLevel } from '@/lib/niche';
import { clearAuthError, deleteAccount, signOut, useAuth } from '@/services/auth';
import { isLevelUnlocked, resetTestPurchases, restorePurchases, usePurchases } from '@/services/purchases';
import { remindersSupported, requestReminderPermission, rescheduleReminders } from '@/services/reminders';
import { syncNow, useSyncStatus } from '@/services/sync';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

export default function AccountScreen() {
  const account = useAuth((s) => s.account);
  const errorMessage = useAuth((s) => s.errorMessage);
  const isBusy = useAuth((s) => s.isBusy);

  useEffect(() => {
    if (errorMessage) {
      showMessage('Something went wrong', errorMessage);
      clearAuthError();
    }
  }, [errorMessage]);

  return (
    <Screen>
      {account ? (
        <Section header="Account">
          <Row icon="person" title={account.displayName ?? account.email ?? 'Signed in'} subtitle={account.displayName ? account.email ?? undefined : undefined} />
          <Separator />
          <SyncRow />
          <Separator />
          <Row title="Sign out" onPress={() => void signOut()} disabled={isBusy} />
          <Separator />
          <Row
            title="Delete account"
            destructive
            disabled={isBusy}
            onPress={async () => {
              const confirmed = await confirmAction(
                'Delete your account?',
                'This permanently deletes your account and the progress synced to it. Progress on this device is kept.',
                'Delete account',
              );
              if (confirmed) void deleteAccount();
            }}
          />
        </Section>
      ) : (
        <SignInSection />
      )}

      <ReminderSection />
      <PurchasesSection />

      <Section header="About">
        <Row title="Data sources & licences" chevron onPress={() => router.push('/you/credits')} />
        <Separator />
        <Row title="Privacy Policy" onPress={() => void WebBrowser.openBrowserAsync(AppLinks.privacyPolicy)} />
        <Separator />
        <Row title="Terms of Use" onPress={() => void WebBrowser.openBrowserAsync(AppLinks.termsOfUse)} />
        <Separator />
        <Row title="Support" onPress={() => void WebBrowser.openBrowserAsync(AppLinks.support)} />
      </Section>
    </Screen>
  );
}

function SyncRow() {
  const palette = usePalette();
  const status = useSyncStatus((s) => s.status);
  const label = status.kind === 'syncing'
    ? 'Syncing…'
    : status.kind === 'synced'
      ? `Synced ${new Date(status.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : status.kind === 'failed'
        ? `Sync failed: ${status.message}`
        : 'Not syncing';
  return (
    <Row
      icon="history"
      title="Sync now"
      subtitle={label}
      iconColor={status.kind === 'failed' ? palette.danger : undefined}
      onPress={() => void syncNow()}
    />
  );
}

function ReminderSection() {
  const palette = usePalette();
  const reminder = useAppStore((s) => s.reminder);
  const setReminder = useAppStore((s) => s.setReminder);
  if (!remindersSupported) return null;

  const update = async (changes: Partial<typeof reminder>) => {
    if (changes.enabled && !(await requestReminderPermission())) {
      showMessage('Notifications are off', 'Allow notifications for Niche Standard in Settings to get a daily reminder.');
      return;
    }
    setReminder(changes);
    await rescheduleReminders();
  };
  const time = new Date(2000, 0, 1, reminder.hour, reminder.minute).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const shift = (minutes: number) => {
    const total = (reminder.hour * 60 + reminder.minute + minutes + 24 * 60) % (24 * 60);
    void update({ hour: Math.floor(total / 60), minute: total % 60 });
  };

  return (
    <Section header="Reminders" footer="A nudge to play the daily challenge. Skipped on days you've already practised.">
      <ToggleRow title="Daily reminder" value={reminder.enabled} onValueChange={(enabled) => void update({ enabled })} />
      {reminder.enabled && (
        <>
          <Separator />
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8 }}>
            <Icon name="bell" size={18} color={palette.tint} />
            <Text style={{ color: palette.text, fontSize: 17, flex: 1 }}>Time</Text>
            <Button title="−" kind="bordered" size="small" onPress={() => shift(-15)} />
            <Text style={{ color: palette.text, fontSize: 17, minWidth: 76, textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityLabel={`Reminder time ${time}`}>
              {time}
            </Text>
            <Button title="+" kind="bordered" size="small" onPress={() => shift(15)} />
          </View>
        </>
      )}
    </Section>
  );
}

function PurchasesSection() {
  const owned = useAppStore((s) => s.ownedProducts);
  const mode = usePurchases((s) => s.mode);
  const palette = usePalette();
  const levels = NICHE_LEVELS.filter((level) => level !== NicheLevel.Mainstream);
  const ownsEverything = levels.every((level) => isLevelUnlocked(level, owned));
  return (
    <Section header="Purchases" footer={mode === 'test' ? 'Test store (Expo Go or web): levels unlock for free here.' : undefined}>
      {levels.map((level, i) => (
        <View key={level}>
          {i > 0 && <Separator />}
          <Row
            icon={NICHE_INFO[level].icon}
            iconColor={NICHE_INFO[level].color}
            title={NICHE_INFO[level].title}
            trailing={<Icon name={isLevelUnlocked(level, owned) ? 'seal' : 'lock'} size={18} color={isLevelUnlocked(level, owned) ? palette.success : palette.secondaryText} />}
          />
        </View>
      ))}
      {!ownsEverything && (
        <>
          <Separator />
          <Row icon="lockOpen" title="Go deeper: unlock levels" chevron onPress={() => router.push('/paywall')} />
        </>
      )}
      <Separator />
      {mode === 'store' ? (
        <Row title="Restore Purchases" onPress={() => void restorePurchases()} />
      ) : (
        <View style={{ padding: 12 }}>
          <Button title="Reset test purchases" kind="plain" size="small" onPress={resetTestPurchases} />
        </View>
      )}
    </Section>
  );
}
