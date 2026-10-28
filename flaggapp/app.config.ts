import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Adds the native Google Sign-In setup when a Google iOS client ID is configured (see
 * .env.example). Everything else lives in app.json.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const plugins = [...(config.plugins ?? [])];
  if (iosClientId) {
    // Google redirects back to the app through its client ID, reversed.
    const iosUrlScheme = iosClientId.split('.').reverse().join('.');
    plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }]);
  }
  return { ...config, name: config.name ?? 'FlagApp', slug: config.slug ?? 'flaggapp', plugins };
};
