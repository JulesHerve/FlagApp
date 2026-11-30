import { Platform } from 'react-native';

/**
 * On iOS the app's frame is the system's own, as Apple's Human Interface Guidelines ask: a
 * native tab bar, navigation bars with large titles, toolbar buttons and search, all drawn in
 * Liquid Glass on iOS 26 and later. Content (cards, flags, buttons) keeps the Flag Hunter
 * design. Android and the web keep the in-page titles and the custom tab bar.
 */
export const nativeChrome = Platform.OS === 'ios';
