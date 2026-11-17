/** Colours accepted by react-native-android-widget. */
export type HexColor = `#${string}`;

/**
 * Bricolage Grotesque, copied into the Android app's assets by the widget config plugin
 * (app.json); a widget refers to a font by its file name.
 */
export const WidgetFonts = {
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  heavy: 'BricolageGrotesque_800ExtraBold',
} as const;

/** Material Symbols (filled), also copied in by the plugin, for the flame and the ticks. */
export const SYMBOL_FONT = 'MaterialSymbols_400Regular_Filled';
export const Symbols = { flame: String.fromCodePoint(0xef55), check: String.fromCodePoint(0xe5ca) };

/** The Or colourway of the Daily Streak widget. */
export const OR = '#FFD21E';
export const SABLE = '#141312';
