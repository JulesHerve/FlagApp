import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Adjusts app.json from settings in .env (see .env.example):
 * - EXPO_PUBLIC_APPLE_SIGN_IN=off leaves out Sign in with Apple, which a free Apple account
 *   (Xcode's "Personal Team") can't sign. With the Apple Developer Program, remove the line.
 * - EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID adds the native Google Sign-In setup.
 * - APPLE_TEAM_ID (your Team ID from Xcode) pre-fills signing for the app and the widgets,
 *   so you don't have to pick the Team again after every prebuild.
 * - EXPO_PUBLIC_APP_GROUP=off leaves out the app group that lets the Daily Streak widget read
 *   your streak, in case your Apple account can't sign it. The widget then asks you to open
 *   the app instead.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const appleSignIn = process.env.EXPO_PUBLIC_APPLE_SIGN_IN !== 'off';
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const bundleIdentifier = config.ios?.bundleIdentifier ?? 'com.julesherve.flagapp';
  const appGroup = process.env.EXPO_PUBLIC_APP_GROUP === 'off' ? undefined : `group.${bundleIdentifier}`;
  const appleTeamId = process.env.APPLE_TEAM_ID || undefined;
  const plugins = [...(config.plugins ?? [])];
  if (!appleSignIn) plugins.push('./plugins/withoutAppleSignIn');
  if (iosClientId) {
    // Google redirects back to the app through its client ID, reversed.
    const iosUrlScheme = iosClientId.split('.').reverse().join('.');
    plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }]);
  }
  return {
    ...config,
    name: config.name ?? 'Niche Standard',
    slug: config.slug ?? 'flaggapp',
    ios: {
      ...config.ios,
      usesAppleSignIn: appleSignIn,
      ...(appleTeamId ? { appleTeamId } : {}),
      entitlements: {
        ...config.ios?.entitlements,
        ...(appGroup ? { 'com.apple.security.application-groups': [appGroup] } : {}),
      },
    },
    extra: { ...config.extra, appGroup },
    plugins,
  };
};
