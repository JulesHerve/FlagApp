// The app's entry point. On Android it first registers the home-screen widgets' background
// handler (src/widgets), which Android runs without opening the app; then Expo Router starts.
import { Platform } from 'react-native';

if (Platform.OS === 'android') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  const { widgetTaskHandler } = require('./src/widgets/handler');
  registerWidgetTaskHandler(widgetTaskHandler);
}

require('expo-router/entry');
