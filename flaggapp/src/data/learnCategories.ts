import { catalog, catalogEntry, packSizes } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import type { CatalogEntry } from '@/data/types';
import type { DirectoryFlag } from '@/lib/directory';
import { nichePacks } from '@/lib/niches';

/**
 * Learn by kind of flag. Each one shows the packs of one or more niches (src/lib/niches.ts).
 * In the order of the purchase tiers: free (countries, islands, bonus), then Uncommon
 * (states, historical), then Niche (the rest).
 */
export const CATEGORIES = [
  { id: 'countries', title: 'Countries', niches: ['countries'] },
  { id: 'islands', title: 'Islands', niches: ['islands'] },
  { id: 'bonus', title: 'Bonus', niches: ['micronations', 'pirates', 'antarctic'] },
  { id: 'subdivisions', title: 'States, counties & towns', niches: ['states', 'counties', 'towns'] },
  { id: 'lost', title: 'Historical', niches: ['lost'] },
  { id: 'peoples', title: 'Peoples & disputed lands', niches: ['peoples'] },
  { id: 'organisations', title: 'Organisations & militaries', niches: ['organisations', 'signals'] },
  { id: 'heads', title: 'Heads of state', niches: ['royals'] },
] as const;

export type CategoryID = (typeof CATEGORIES)[number]['id'];

const packsByCategory = nichePacks(catalog);

/** Each category's packs, in alphabetical order. */
export const categoryPacks: Record<CategoryID, CatalogEntry[]> = Object.fromEntries(
  CATEGORIES.map((item) => [
    item.id,
    [...new Set(item.niches.flatMap((niche) => packsByCategory[niche] ?? []))]
      .map((id) => catalogEntry(id))
      .filter((entry): entry is CatalogEntry => entry != null)
      .sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' })),
  ]),
) as Record<CategoryID, CatalogEntry[]>;

/** Three flags to show beside each category: the best-known ones, from different packs where it can. */
export const categoryFlags: Record<CategoryID, DirectoryFlag[]> = Object.fromEntries(
  CATEGORIES.map((item) => {
    const ids = new Set(categoryPacks[item.id].map((entry) => entry.id));
    const flags = flagDirectory.flags.filter((flag) => ids.has(flag.p)).sort((a, b) => a.s - b.s);
    const picked: DirectoryFlag[] = [];
    const usedPacks = new Set<string>();
    for (const flag of flags) {
      if (picked.length === 3) break;
      if (!usedPacks.has(flag.p)) {
        picked.push(flag);
        usedPacks.add(flag.p);
      }
    }
    for (const flag of flags) {
      if (picked.length === 3) break;
      if (!picked.includes(flag)) picked.push(flag);
    }
    return [item.id, picked];
  }),
) as Record<CategoryID, DirectoryFlag[]>;


/** The share of a category's flags you know, from each pack's progress. */
export function categoryLearned(category: CategoryID, progress: Record<string, number>): number {
  let known = 0;
  let total = 0;
  for (const entry of categoryPacks[category]) {
    const size = packSizes[entry.id] ?? 0;
    known += (progress[entry.id] ?? 0) * size;
    total += size;
  }
  return total > 0 ? known / total : 0;
}

export const categoryByID = (id: string | undefined) => CATEGORIES.find((item) => item.id === id);
