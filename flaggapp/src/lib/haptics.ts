import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * The app's haptic vocabulary, in one place so every screen feels the same. All calls are
 * fire-and-forget: a device without a Taptic Engine (or the web) simply does nothing.
 */
const enabled = Platform.OS === 'ios' || Platform.OS === 'android';

export const haptics = {
  /** A button or chip press. */
  tap: () => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** A toggle or a picked option. */
  select: () => {
    if (enabled) void Haptics.selectionAsync().catch(() => {});
  },
  /** A right answer, a purchase, a kept streak. */
  success: () => {
    if (enabled) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  /** A wrong answer. */
  error: () => {
    if (enabled) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};
