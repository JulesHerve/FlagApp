// The Flag of the Day home-screen widget (WidgetKit), linked into the Xcode project by
// @bacons/apple-targets when you run `npx expo prebuild`. Its flags and their order come
// from tools/widget_data.mjs (assets/flags.json and images.json).
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = () => ({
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
});
