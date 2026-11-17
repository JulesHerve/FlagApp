import { Platform } from 'react-native';

/**
 * Words that differ between the App Store (iPhone) and Google Play (Android) builds. On the
 * web, where neither store exists, the copy points people to the phone app.
 */
export const isAndroid = Platform.OS === 'android';

/** "the iPhone app" / "the Android app" / "the phone app" (on the web). */
export const phoneApp = Platform.OS === 'ios' ? 'the iPhone app' : Platform.OS === 'android' ? 'the Android app' : 'the phone app';

/** The account purchases are charged to. */
export const storeAccount = isAndroid ? 'Google Account' : 'Apple Account';

/** The store the app is sold in. */
export const storeName = isAndroid ? 'Google Play' : 'the App Store';
