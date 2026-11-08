// Removes the Sign in with Apple entitlement, for builds signed with a free Apple account
// (Xcode's "Personal Team"), which can't have it. app.config.ts adds this plugin when .env has
// EXPO_PUBLIC_APPLE_SIGN_IN=off. expo-apple-authentication adds the entitlement whenever it's
// installed, after other plugins run, so this edits the written file once prebuild is done.
const fs = require('fs');
const plist = require('@expo/plist').default;
const { IOSConfig, withFinalizedMod } = require('expo/config-plugins');

module.exports = function withoutAppleSignIn(config) {
  return withFinalizedMod(config, [
    'ios',
    (config) => {
      const file = IOSConfig.Entitlements.getEntitlementsPath(config.modRequest.projectRoot);
      if (file && fs.existsSync(file)) {
        const entitlements = plist.parse(fs.readFileSync(file, 'utf8'));
        delete entitlements['com.apple.developer.applesignin'];
        fs.writeFileSync(file, plist.build(entitlements));
      }
      return config;
    },
  ]);
};
