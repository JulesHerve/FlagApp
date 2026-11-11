// The home-screen widgets (WidgetKit): Flag of the Day and Daily Streak, linked into the Xcode
// project by @bacons/apple-targets when you run `npx expo prebuild`. Flag of the Day's flags
// and their order come from tools/widget_data.mjs (assets/flags.json and images.json); Daily
// Streak reads the days you practised from the app group set up in app.config.ts.
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'FlagOfTheDay',
  displayName: 'Flag of the Day',
  bundleIdentifier: '.widget',
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit'],
  colors: {
    $accent: { color: '#D4371C', darkColor: '#E5502F' },
    $widgetBackground: { color: '#ECEDEF', darkColor: '#121316' },
    Ink: { color: '#121316', darkColor: '#ECEDEF' },
    InkText: { color: '#FFFFFF', darkColor: '#121316' },
    Secondary: { color: '#5F626A', darkColor: '#A0A3AA' },
    Specimen: { color: '#FFFFFF', darkColor: '#1E1F23' },
  },
  images: require('./images.json'),
  // Same app group as the app, so the Daily Streak widget can read your streak.
  entitlements: config.ios?.entitlements?.['com.apple.security.application-groups']
    ? { 'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'] }
    : {},
});
