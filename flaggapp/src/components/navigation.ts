import { router } from 'expo-router';

import { nativeChrome } from '@/lib/nativeChrome';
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

/**
 * A tab's first screen. On iOS: a native navigation bar with a large title (in Bricolage)
 * that folds into the bar as you scroll, over content that scrolls underneath it; on iOS 26
 * and later the bar is see-through with the system's soft scroll edge, and its buttons sit in
 * Liquid Glass. Elsewhere the page draws its own title (TabTitle) and there's no bar.
 */
export function tabRootOptions(title: string) {
  return nativeChrome
    ? {
        title,
        headerShown: true,
        headerLargeTitle: true,
        headerTransparent: true,
        headerStyle: { backgroundColor: 'transparent' },
      }
    : { title, headerShown: false };
}

