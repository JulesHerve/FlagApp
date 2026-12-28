import { InputAccessoryView, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { useT } from '@/i18n';
import { usePalette } from '@/theme';

/** Give a TextInput `inputAccessoryViewID={KEYBOARD_BAR}` to show the hide button above its keyboard. */
export const KEYBOARD_BAR = 'hide-keyboard';

/**
 * A slim bar above the iOS keyboard with a button that puts the keyboard away. Mounted once,
 * in the root layout; every text field in the app points at it. Android has its own back
 * gesture for this, so nothing is drawn there.
 */
export function KeyboardBar() {
  const t = useT();
  const palette = usePalette();
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={KEYBOARD_BAR}>
      <View style={[styles.bar, { backgroundColor: palette.card, borderTopColor: palette.separator }]}>
        <Pressable
          onPress={() => Keyboard.dismiss()}
          accessibilityRole="button"
          accessibilityLabel={t('Hide keyboard')}
          hitSlop={8}
          style={({ pressed }) => [styles.button, { opacity: pressed ? 0.5 : 1 }]}>
          <Icon name="hideKeyboard" size={22} color={palette.text} />
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12, height: 44, alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
