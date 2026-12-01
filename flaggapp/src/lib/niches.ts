import type { CatalogData } from '@/data/types';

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
  /** Packs not built yet: shown, but can't be picked. */
  comingSoon?: boolean;
}

export const NICHES: Niche[] = [
  { id: 'towns', title: 'Cities & towns' },
  { id: 'counties', title: 'Counties & shires' },
  { id: 'islands', title: 'Islands' },
  { id: 'states', title: 'States & provinces' },
  { id: 'countries', title: 'Countries' },
  { id: 'lost', title: 'Lost countries' },
  { id: 'micronations', title: 'Micronations' },
  { id: 'signals', title: 'Signal flags' },
  { id: 'royals', title: 'Royal & presidential standards' },
  { id: 'organisations', title: 'Organisations & militaries' },
  { id: 'pirates', title: 'Pirate flags' },
  { id: 'peoples', title: 'Peoples & disputed lands' },
  { id: 'antarctic', title: 'Antarctic flags' },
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
  switch (placeOf(packTitle).tag) {
    case 'COUNTRY':
    case 'NATION':
      niches.push('countries');
      break;
    case 'TOWN':
      niches.push('towns');
      break;
    case 'COUNTY':
      niches.push('counties');
      break;
    case 'TERRITORY':
    case 'ISLAND':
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
      for (const niche of packNiches(entry.id, entry.title, section.id)) result[niche]?.push(entry.id);
    }
  }
  return result;
}

/** "Cities, islands, states" */
export function nicheSummary(ids: readonly string[]): string {
  const titles = NICHES.filter((niche) => ids.includes(niche.id)).map((niche) => niche.title.split(' ')[0].toLowerCase());
  if (titles.length === 0) return 'None yet';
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
