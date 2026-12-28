import { locale, onLanguageChange } from '@/i18n';
import { NicheIndex, levelFromNumber, type NicheLevel } from '@/lib/niche';

import { packLoaders } from './generated/packs';
import type { Pack, Region } from './regions';
import { translateCatalog, translateDailyFlags, translatePack } from './translate';
import type { CatalogData, CatalogEntry, DailyFlag, NicheIndexData } from './types';

export * from './regions';

// require() rather than import so TypeScript doesn't infer types for the large JSON files.
const fullCatalog: CatalogData = require('../../assets/packs/catalog.json');
/**
 * The packs the app ships. Packs not built yet ("coming soon") stay in catalog.json, for the
 * README and the content pipeline, but the app doesn't show them.
 */
export const catalog: CatalogData = {
  ...fullCatalog,
  sections: fullCatalog.sections
    .map((section) => ({ ...section, packs: section.packs.filter((entry) => entry.available) }))
    .filter((section) => section.packs.length > 0),
};
export const nicheIndex = new NicheIndex(require('../../assets/packs/niche.json') as NicheIndexData);
/** Coarse world land drawn beneath every map for context. */
export const basemap: { polygons: number[][][] } = require('../../assets/packs/basemap.json');
export const dailyFlags: DailyFlag[] = require('../../assets/packs/flag-of-the-day.json');

export const catalogEntries: CatalogEntry[] = catalog.sections.flatMap((section) => section.packs);

export function catalogEntry(id: string): CatalogEntry | undefined {
  return catalogEntries.find((entry) => entry.id === id);
}

/** Number of regions in each available pack. */
export const packSizes: Record<string, number> = Object.fromEntries(
  catalogEntries.filter((entry) => entry.available).map((entry) => [entry.id, entry.regionCount ?? 0]),
);

export const entryLevel = (entry: CatalogEntry): NicheLevel => levelFromNumber(entry.level);
export const packLevel = (pack: Pack): NicheLevel => levelFromNumber(pack.level);

/** Available packs at a nicheness level, most mainstream first. */
export function availableEntries(level: NicheLevel): CatalogEntry[] {
  return catalogEntries
    .filter((entry) => entry.available && entryLevel(entry) === level)
    .sort((a, b) => (a.niche ?? 0) - (b.niche ?? 0) || a.title.localeCompare(b.title, locale()));
}

const packs = new Map<string, Pack>();

/** Loads a bundled pack (cached after the first time). */
export function loadPack(id: string): Pack | null {
  const cached = packs.get(id);
  if (cached) return cached;
  const loader = packLoaders[id];
  if (!loader) return null;
  const pack = translatePack(loader());
  packs.set(id, pack);
  return pack;
}

/** Puts the names, notes and titles into the chosen language: now, and whenever it changes. */
function translateAll(): void {
  translateCatalog(catalog);
  translateDailyFlags(dailyFlags);
  packs.forEach(translatePack);
}
translateAll();
onLanguageChange(translateAll);

/** A pack's title from its English one, as friends' profiles store it. */
export const packTitle = (english: string): string => catalogEntries.find((entry) => entry.english === english)?.title ?? english;

export function findRegion(packID: string, regionID: string): Region | undefined {
  return loadPack(packID)?.regions.find((region) => region.id === regionID);
}

