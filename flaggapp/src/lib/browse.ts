import type { CatalogData, CatalogEntry } from '@/data/types';

import { levelFromNumber, NICHE_INFO, NICHE_LEVELS, type NicheLevel } from './niche';
import { compareTuples } from './random';

/** How the Learn tab groups packs. */
export type BrowseMode = 'category' | 'nicheness';

/** A group on the Learn tab: a catalog section, or a nicheness level. */
export interface PackGroup {
  id: string;
  title: string;
  icon: string;
  level: NicheLevel | null;
  packs: CatalogEntry[];
}

export function packGroups(catalog: CatalogData, mode: BrowseMode): PackGroup[] {
  if (mode === 'category') {
    return catalog.sections.map((section) => ({ id: section.id, title: section.title, icon: section.symbol, level: null, packs: section.packs }));
  }
  const entries = catalog.sections.flatMap((section) => section.packs);
  return NICHE_LEVELS.map((level) => ({
    id: `level-${level}`,
    title: NICHE_INFO[level].title,
    icon: NICHE_INFO[level].icon,
    level,
    // Available packs first, each from most mainstream to most niche.
    packs: entries
      .filter((entry) => levelFromNumber(entry.level) === level)
      .sort((a, b) => compareTuples([a.available ? 0 : 1, a.niche ?? 0, a.title], [b.available ? 0 : 1, b.niche ?? 0, b.title])),
  }));
}

export function matchesSearch(entry: CatalogEntry, search: string): boolean {
  const query = search.trim().toLowerCase();
  return !query || entry.title.toLowerCase().includes(query) || (entry.subtitle?.toLowerCase().includes(query) ?? false) || (entry.english?.toLowerCase().includes(query) ?? false);
}
