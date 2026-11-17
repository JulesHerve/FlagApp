'use no memo';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { catalog, dailyFlags } from '@/data/catalog';
import { flagImages } from '@/data/generated/flags';
import { useAppStore } from '@/state/store';

import { DailyStreakWidget } from './DailyStreakWidget';
import { flagWidgetData, streakWidgetData } from './data';
import { FlagOfTheDayWidget } from './FlagOfTheDayWidget';

const flagTones: Record<string, string> = require('../../assets/packs/flag-tones.json');
const flagShapes: Record<string, [number, number]> = require('../../assets/packs/flag-shapes.json');

export const WIDGET_NAMES = { flagOfTheDay: 'FlagOfTheDay', dailyStreak: 'DailyStreak' } as const;

/** The days you practised, from the saved app state (loaded first when the app isn't open). */
async function activityDates(): Promise<number[]> {
  if (!useAppStore.persist.hasHydrated()) await useAppStore.persist.rehydrate();
  return useAppStore.getState().results.map((result) => result.date);
}

/** The JSX for one widget at a size, for now. */
export async function renderWidgetFor(name: string, width: number, height: number, now = new Date()) {
  if (name === WIDGET_NAMES.dailyStreak) {
    return <DailyStreakWidget data={streakWidgetData(await activityDates(), now)} width={width} />;
  }
  const data = flagWidgetData(now, dailyFlags, flagTones, catalog.rankedFlags ?? 0);
  const shape = data ? flagShapes[data.asset] : undefined;
  return (
    <FlagOfTheDayWidget
      data={data}
      image={data ? flagImages[data.asset] : undefined}
      ratio={shape ? shape[0] / shape[1] : 1.5}
      width={width}
      height={height}
    />
  );
}

/**
 * Android calls this (in the background, without opening the app) when a widget is added,
 * resized or due for its half-hourly update. Taps open the app through deep links, so there
 * are no click actions to handle here.
 */
export async function widgetTaskHandler({ widgetInfo, widgetAction, renderWidget }: WidgetTaskHandlerProps): Promise<void> {
  switch (widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      renderWidget(await renderWidgetFor(widgetInfo.widgetName, widgetInfo.width, widgetInfo.height));
      break;
    default:
      break;
  }
}
