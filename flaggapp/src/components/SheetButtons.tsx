import { Stack } from 'expo-router';

import { t } from '@/i18n';
import { nativeChrome } from '@/lib/nativeChrome';

import { closeScreen } from './navigation';

/**
 * The system's own buttons for sheets and full-screen modals on iOS, as the Human Interface
 * Guidelines describe them: ✕ at the top left to close without doing anything, ✓ at the top
 * right to confirm. On iOS 26 and later they sit in Liquid Glass, Done tinted. They render
 * nothing on Android and the web, where screens keep their own text buttons.
 */
export function CloseButton({ onPress = closeScreen, label = t('Close') }: { onPress?: () => void; label?: string }) {
  if (!nativeChrome) return null;
  return (
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.Button icon="xmark" accessibilityLabel={label} onPress={onPress} />
    </Stack.Toolbar>
  );
}

export function DoneButton({ onPress = closeScreen, disabled }: { onPress?: () => void; disabled?: boolean }) {
  if (!nativeChrome) return null;
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon="checkmark" variant="done" accessibilityLabel={t('Done')} disabled={disabled} onPress={onPress} />
    </Stack.Toolbar>
  );
}
