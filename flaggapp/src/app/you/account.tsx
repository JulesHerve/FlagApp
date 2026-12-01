import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { confirmAction, showMessage } from '@/services/dialogs';
import { Icon } from '@/components/Icon';
import { SignInSection } from '@/components/SignInSection';
import { Button, Row, Screen, Section, SegmentedControl, Separator, ToggleRow } from '@/components/ui';
import { AppLinks } from '@/lib/links';
import { clearAuthError, deleteAccount, signOut, useAuth } from '@/services/auth';
import { isTierUnlocked, resetTestPurchases, restorePurchases, TIERS, usePurchases, type Tier } from '@/services/purchases';
import { remindersSupported, requestReminderPermission, rescheduleReminders, sendTestReminder, skippedToday } from '@/services/reminders';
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

      <AppearanceSection />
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

/** System, Light or Dark. */
function AppearanceSection() {
  const appearance = useAppStore((s) => s.appearance) ?? 'system';
  const setAppearance = useAppStore((s) => s.setAppearance);
  return (
    <Section header="Appearance">
      <View style={{ padding: 12 }}>
        <SegmentedControl
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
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
      showMessage('Notifications are off', 'Allow notifications for Flag Hunter in Settings to get a daily reminder.');
      return;
    }
    setReminder(changes);
    try {
      await rescheduleReminders();
    } catch (error) {
      showMessage("Couldn't set the reminder", error instanceof Error ? error.message : String(error));
    }
  };
  const test = async () => {
    if (!(await requestReminderPermission())) {
      showMessage('Notifications are off', 'Allow notifications for Flag Hunter in Settings → Notifications.');
      return;
    }
    try {
      await sendTestReminder();
      showMessage('Test reminder on its way', 'It arrives in about 5 seconds. Go to the Home Screen to see it as a banner.');
    } catch (error) {
      showMessage("Couldn't send a test", error instanceof Error ? error.message : String(error));
    }
  };
  const time = new Date(2000, 0, 1, reminder.hour, reminder.minute).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const shift = (minutes: number) => {
    const total = (reminder.hour * 60 + reminder.minute + minutes + 24 * 60) % (24 * 60);
    void update({ hour: Math.floor(total / 60), minute: total % 60 });
  };

  return (
    <Section
      header="Reminders"
      footer={reminder.enabled && skippedToday()
        ? "You've practised today, so the next reminder comes tomorrow."
        : "A nudge to play the daily challenge. Skipped on days you've already practised."}>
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
          <Separator />
          <Row title="Send a test reminder" subtitle="Check that notifications reach you." onPress={() => void test()} />
        </>
      )}
    </Section>
  );
}

function PurchasesSection() {
  const owned = useAppStore((s) => s.ownedProducts);
  const mode = usePurchases((s) => s.mode);
  const palette = usePalette();
  const paid = TIERS.filter((tier) => tier.productID != null);
  const unlocked = (tier: Tier) => isTierUnlocked(tier.id, owned);
  return (
    <Section header="Purchases" footer={mode === 'test' ? 'Test store (web): tiers unlock for free here.' : undefined}>
      {paid.map((tier, i) => (
        <View key={tier.id}>
          {i > 0 && <Separator />}
          <Row
            title={tier.title}
            subtitle={tier.tagline}
            trailing={<Icon name={unlocked(tier) ? 'seal' : 'lock'} size={18} color={unlocked(tier) ? palette.success : palette.secondaryText} />}
          />
        </View>
      ))}
      {!paid.every(unlocked) && (
        <>
          <Separator />
          <Row icon="lockOpen" title="Go deeper: unlock more packs" chevron onPress={() => router.push('/paywall')} />
        </>
      )}
      <Separator />
      {mode === 'store' ? (
        <Row title="Restore purchases" subtitle="Purchases also come back on their own when the app opens." onPress={() => void restorePurchases()} />
      ) : (
        <View style={{ padding: 12 }}>
          <Button title="Reset test purchases" kind="plain" size="small" onPress={resetTestPurchases} />
        </View>
      )}
    </Section>
  );
}
