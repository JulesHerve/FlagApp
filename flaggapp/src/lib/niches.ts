import type { CatalogData } from '@/data/types';
import { t } from '@/i18n';

import type { DirectoryFlag, FlagDirectory } from './directory';
import { daySeed, seededRandom, shuffled } from './random';
import { placeOf } from './specimen';

/**
 * The kinds of flag a player can follow, picked when they first open the app. Today's
 * "From your niches" row draws from them.
 */
export interface Niche {
  id: string;
  title: string;
  /** For "Cities, islands, states". */
  short: string;
  /** Packs not built yet: shown, but can't be picked. */
  comingSoon?: boolean;
}

export const NICHES: Niche[] = [
  { id: 'towns', get title() { return t('Cities & towns'); }, get short() { return t('cities|in a list'); } },
  { id: 'counties', get title() { return t('Counties & shires'); }, get short() { return t('counties|in a list'); } },
  { id: 'islands', get title() { return t('Islands'); }, get short() { return t('islands|in a list'); } },
  { id: 'states', get title() { return t('States & provinces'); }, get short() { return t('states|in a list'); } },
  { id: 'countries', get title() { return t('Countries'); }, get short() { return t('countries|in a list'); } },
  { id: 'lost', get title() { return t('Lost countries'); }, get short() { return t('lost countries|in a list'); } },
  { id: 'micronations', get title() { return t('Micronations'); }, get short() { return t('micronations|in a list'); } },
  { id: 'signals', get title() { return t('Signal flags'); }, get short() { return t('signal flags|in a list'); } },
  { id: 'royals', get title() { return t('Royal & presidential standards'); }, get short() { return t('royal standards|in a list'); } },
  { id: 'organisations', get title() { return t('Organisations & militaries'); }, get short() { return t('organisations|in a list'); } },
  { id: 'pirates', get title() { return t('Pirate flags'); }, get short() { return t('pirates|in a list'); } },
  { id: 'peoples', get title() { return t('Peoples & disputed lands'); }, get short() { return t('peoples|in a list'); } },
  { id: 'antarctic', get title() { return t('Antarctic flags'); }, get short() { return t('Antarctica|in a list'); } },
];

/** Packs that aren't places, by niche. */
const SPECIAL_PACKS: Record<string, string> = {
  micronations: 'micronations',
  maritime: 'signals',
  'royal-standards': 'royals',
  'presidential-standards': 'royals',
  'former-presidential-standards': 'royals',
  'international-bodies': 'organisations',
  'naval-ensigns': 'organisations',
  'military-flags': 'organisations',
  'pirate-flags': 'pirates',
  peoples: 'peoples',
  'disputed-territories': 'peoples',
  'breakaway-regions': 'peoples',
  antarctic: 'antarctic',
};

/** Picked for new players who skip choosing. */
export const DEFAULT_NICHES = ['towns', 'islands', 'states'];

/**
 * Packs of islands that aren't countries (dependencies and their parts). Island countries'
 * divisions (Comoros, Malta, Palau…) are under States, counties & towns, with other countries'.
 */
const ISLAND_PACKS = new Set(['territories', 'wf-kingdoms', 'channel-islands']);
/** Island countries, whose packs read as islands by name but are a country's divisions. */
const ISLAND_COUNTRY_PACKS = new Set([
  'km-islands', 'fm-states', 'pw-states', 'sb-provinces', 'vu-provinces', 'cv-municipalities', 'mt-local-councils', 'tt-regions-boroughs',
]);

/** The niches a pack belongs to. */
export function packNiches(packID: string, packTitle: string, sectionID: string): string[] {
  const niches: string[] = [];
  if (ISLAND_PACKS.has(packID)) niches.push('islands');
  if (SPECIAL_PACKS[packID]) return [SPECIAL_PACKS[packID]];
  if (sectionID === 'historical') return [...niches, 'lost'];
  if (ISLAND_COUNTRY_PACKS.has(packID)) return ['states'];
  switch (placeOf(packTitle).type) {
    case 'Country':
    case 'Nation':
      niches.push('countries');
      break;
    case 'Town':
      niches.push('towns');
      break;
    case 'County':
      niches.push('counties');
      break;
    case 'Territory':
    case 'Island':
      if (!niches.includes('islands')) niches.push('islands');
      break;
    default:
      niches.push('states');
  }
  return niches;
}

/** Niche ID → the available packs in it. */
export function nichePacks(catalog: CatalogData): Record<string, string[]> {
  const result: Record<string, string[]> = Object.fromEntries(NICHES.map((niche) => [niche.id, []]));
  for (const section of catalog.sections) {
    for (const entry of section.packs) {
      if (!entry.available) continue;
      for (const niche of packNiches(entry.id, entry.english ?? entry.title, section.id)) result[niche]?.push(entry.id);
    }
  }
  return result;
}

/** "Cities, islands, states" */
export function nicheSummary(ids: readonly string[]): string {
  const titles = NICHES.filter((niche) => ids.includes(niche.id)).map((niche) => niche.short);
  if (titles.length === 0) return t('None yet');
  const text = titles.join(', ');
  return text[0].toUpperCase() + text.slice(1);
}

/** Today's picks from the player's niches: the same all day, different tomorrow. */
export function nicheFeed(
  niches: readonly string[],
  packsByNiche: Record<string, string[]>,
  directory: FlagDirectory,
  day: number,
  count = 8,
): DirectoryFlag[] {
  const packs = new Set(niches.flatMap((niche) => packsByNiche[niche] ?? []));
  const assets = new Set([...packs].flatMap((packID) => directory.packs[packID] ?? []));
  const candidates = directory.flags.filter((flag) => assets.has(flag.a));
  return shuffled(candidates, seededRandom(daySeed(day, 0x6e1c4en))).slice(0, count);
}
