import { router } from 'expo-router';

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

/**
 * Closes a sheet or full-screen page. Back to what's under it, or to Today when nothing is:
 * a widget or a link can open a page before the rest of the app.
 */
export function closeScreen() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** A tab's first screen draws its own bar (TabScreen), so there's no navigation bar. */
export function tabRootOptions(title: string) {
  return { title, headerShown: false };
}
