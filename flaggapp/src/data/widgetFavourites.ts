import { levelForScore } from '@/lib/niche';
import type { FavouriteRecord } from '@/lib/records';

import { nicheIndex } from './catalog';
import { flagTone, shelfFlags } from './directory';

/** A favourite as the Favourite Flags widget reads it: DailyFlag in targets/widget/FlagOfTheDay.swift. */
export interface WidgetFlag {
  name: string;
  asset: string;
  image: string;
  place: string;
  depth: number;
  level: string;
  rank: number;
  percentile: number;
  background: string;
  inkText: boolean;
  packID: string;
  regionID: string;
}

/** In English: the widget translates them itself. The same as LEVELS in tools/widget_data.mjs. */
const LEVELS = ['Known', 'Regional', 'Niche', 'Deep cut', 'Singular'];
/** The newest favourites sent to the widget: a week of a new one every ten minutes. */
const MOST = 1000;

/** Your favourites for the widget, newest first, in the app's language. */
export function widgetFavourites(favourites: Record<string, FavouriteRecord>): WidgetFlag[] {
  return shelfFlags(favourites).slice(0, MOST).map(({ flag, record }) => {
    const tone = flagTone(flag.a);
    const depth = Math.round(flag.s);
    return {
      name: flag.n,
      asset: flag.a,
      image: `flag_${flag.a.replace(/[^A-Za-z0-9]/g, '_')}`,
      place: '',
      depth,
      level: LEVELS[levelForScore(depth) - 1],
      rank: flag.k,
      percentile: flag.k ? Math.min(99, Math.max(1, Math.round((flag.k / nicheIndex.total) * 100))) : 0,
      background: tone.background.slice(1),
      inkText: tone.text === 'ink',
      // The page Favourites opens.
      packID: record.packID,
      regionID: record.regionID,
    };
  });
}
