// The home-screen widgets (WidgetKit): Flag of the Day, Favourite Flags, Daily Streak and Flag Facts, linked into
// the Xcode project by @bacons/apple-targets when you run `npx expo prebuild`. Flag of the Day's
// flags and their order come from tools/widget_data.mjs (assets/flags.json and images.json), as
// do Flag Facts' (assets/facts.json; its pictures are read from the app itself). Daily Streak
// reads the days you practised, and Favourite Flags your favourites, from the app group set up in app.config.ts.
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'FlagOfTheDay',
  displayName: 'Flag of the Day',
  bundleIdentifier: '.widget',
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit', 'AppIntents'],
  colors: {
    $accent: { color: '#FFD21E', darkColor: '#FFD21E' },
    $widgetBackground: { color: '#F6F5F4', darkColor: '#141312' },
    Ink: { color: '#141312', darkColor: '#F6F5F4' },
    InkText: { color: '#FFFFFF', darkColor: '#141312' },
    Secondary: { color: '#615D59', darkColor: '#A39E98' },
    Specimen: { color: '#FFFFFF', darkColor: '#1F1E1C' },
  },
  images: require('./images.json'),
  // Same app group as the app, so the Daily Streak widget can read your streak.
  entitlements: config.ios?.entitlements?.['com.apple.security.application-groups']
    ? { 'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'] }
    : {},
});
