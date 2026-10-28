import { Fonts, usePalette } from '@/theme';

/** Header styling shared by every stack: display type on the page's own background. */
export function useStackOptions() {
  const palette = usePalette();
  return {
    headerBackButtonDisplayMode: 'minimal' as const,
    headerTintColor: palette.text,
    headerStyle: { backgroundColor: palette.background },
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerTitleStyle: { fontFamily: Fonts.displayBold, color: palette.text },
    headerLargeTitleStyle: { fontFamily: Fonts.display, color: palette.text },
    contentStyle: { backgroundColor: palette.background },
  };
}
