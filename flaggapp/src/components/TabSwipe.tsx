import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Directions, GestureDetector, useFlingGesture, useSimultaneousGestures } from 'react-native-gesture-handler';

/** The tabs in order, left to right, as in the tab bar. */
const TAB_ROUTES = ['/', '/learn', '/atlas', '/shelf'] as const;

/**
 * Swipe left or right on a tab's main screen to move to the next or previous tab. A quick
 * horizontal flick only: scrolling up and down, and slower drags, are left alone.
 */
export function TabSwipe({ index, children }: { index: number; children: ReactNode }) {
  const go = (to: number) => {
    const route = TAB_ROUTES[to];
    if (route) router.navigate(route);
  };
  const next = useFlingGesture({ runOnJS: true, direction: Directions.LEFT, onActivate: () => go(index + 1) });
  const previous = useFlingGesture({ runOnJS: true, direction: Directions.RIGHT, onActivate: () => go(index - 1) });
  return (
    <GestureDetector gesture={useSimultaneousGestures(next, previous)}>
      <View style={{ flex: 1 }} collapsable={false}>
        {children}
      </View>
    </GestureDetector>
  );
}
