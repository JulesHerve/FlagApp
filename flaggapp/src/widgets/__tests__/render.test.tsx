// Builds each widget the way react-native-android-widget does on the phone (it calls the
// components as plain functions), at a small and a wide size, so layout mistakes such as
// fragments or `false` children fail here rather than on a home screen.
import type { JSX } from 'react';

import { renderWidgetFor, WIDGET_NAMES } from '../handler';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

// Internal to the library (no public types), so loaded untyped.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { buildWidgetTree } = require('react-native-android-widget/lib/commonjs/api/build-widget-tree') as { buildWidgetTree: (jsx: JSX.Element) => unknown };

type Tree = { type: string; props: Record<string, unknown>; children?: Tree[] };
const texts = (tree: Tree): string[] => [
  ...(typeof tree.props?.text === 'string' ? [tree.props.text] : []),
  ...(tree.children ?? []).flatMap(texts),
];

describe.each([['small', 170, 170], ['wide', 340, 170]])('%s widgets', (_size, width, height) => {
  it('builds Flag of the Day', async () => {
    const tree = buildWidgetTree(await renderWidgetFor(WIDGET_NAMES.flagOfTheDay, width, height, new Date(2026, 10, 17))) as Tree;
    const words = texts(tree);
    expect(words.length).toBeGreaterThan(0);
    if (width >= 250) expect(words).toContain('Depth');
  });

  it('builds Daily Streak', async () => {
    const tree = buildWidgetTree(await renderWidgetFor(WIDGET_NAMES.dailyStreak, width, height, new Date(2026, 10, 17))) as Tree;
    expect(texts(tree).join(' ')).toContain('Open Flag Hunter to start your streak.');
  });
});
