import { router, useNavigation } from 'expo-router';
import { CommonActions } from 'expo-router/react-navigation';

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

/** At most this many flag pages stacked on top of each other. */
const MAX_FLAG_PAGES = 3;

/**
 * Opens a flag's page from another flag's page (a lookalike). Flag pages stack up; once
 * three are open, the oldest one is closed as the new one opens.
 */
export function useOpenFlag() {
  const navigation = useNavigation();
  return (packId: string, regionId: string) => {
    const state = navigation.getState();
    const flagPages = state?.routes.filter((route) => route.name === 'region') ?? [];
    if (state && flagPages.length >= MAX_FLAG_PAGES) {
      const routes = state.routes.filter((route) => route.key !== flagPages[0].key);
      navigation.dispatch(CommonActions.reset({ ...state, routes, index: routes.length - 1 }));
    }
    router.push({ pathname: '/region', params: { packId, regionId } });
  };
}
