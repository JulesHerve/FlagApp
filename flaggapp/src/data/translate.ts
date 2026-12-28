import { language, type Language } from '@/i18n';

import type { CatalogData, DailyFlag, PackData, RegionData } from './types';

/**
 * The names, notes and pack titles in the chosen language (src/i18n/places, written by
 * tools/build_languages.py). The app's data files are in English; these functions write the
 * translations over it where it's held in memory, keeping the English to go back to.
 */
interface Places {
  /** English name → its name. "packID|name" where one pack's differs from the rest. */
  names: Record<string, string>;
  /** English name → other names, shown under "Also known as" and accepted when typed. */
  aliases: Record<string, string[]>;
  /** Pack, section and round titles and subtitles. */
  titles: Record<string, string>;
  notes: Record<string, string>;
  /** Words that don't matter in a typed answer: "" for every pack ("la"), or by the English word a pack ignores. A pack's ID has just that pack's. */
  ignored: Record<string, string[]>;
}

 
const files: Record<Exclude<Language, 'en'>, () => Places> = {
  fr: () => require('../i18n/places/fr.json') as Places,
  es: () => require('../i18n/places/es.json') as Places,
  de: () => require('../i18n/places/de.json') as Places,
  pt: () => require('../i18n/places/pt.json') as Places,
};
 

function places(): Places | null {
  const chosen = language();
  return chosen === 'en' ? null : files[chosen]();
}

const originals = new WeakMap<object, object>();
/** An object's English fields, as they were before any translation. */
function english<T extends object>(item: T): T {
  const kept = originals.get(item);
  if (kept) return kept as T;
  const copy = { ...item };
  originals.set(item, copy);
  return copy;
}

const nameIn = (found: Places | null, packID: string, name: string) => found?.names[`${packID}|${name}`] ?? found?.names[name] ?? name;
const titleIn = (found: Places | null, title: string) => found?.titles[title] ?? title;

function translateRegion(region: RegionData, packID: string, found: Places | null): void {
  const source = english(region);
  region.name = nameIn(found, packID, source.name);
  if (source.note) region.note = found?.notes[source.note] ?? source.note;
  if (!found) {
    region.aliases = source.aliases;
    delete region.answers;
    return;
  }
  // English names are still right answers, but aren't shown unless the name is the same.
  const own = found.aliases[`${packID}|${source.name}`] ?? found.aliases[source.name];
  region.aliases = own ?? (region.name === source.name ? source.aliases : undefined);
  region.answers = [source.name, ...(source.aliases ?? [])];
}

export function translatePack(pack: PackData): PackData {
  const found = places();
  const source = english(pack);
  pack.title = titleIn(found, source.title);
  if (source.subtitle) pack.subtitle = titleIn(found, source.subtitle);
  if (source.flagNote) pack.flagNote = found?.notes[source.flagNote] ?? source.flagNote;
  if (source.disputedNote) pack.disputedNote = found?.notes[source.disputedNote] ?? source.disputedNote;
  pack.ignoredWords = found
    ? [...source.ignoredWords, ...(found.ignored[pack.id] ?? ['', ...source.ignoredWords].flatMap((word) => found.ignored[word] ?? []))]
    : source.ignoredWords;
  pack.english = source.title;
  for (const region of pack.regions) translateRegion(region, pack.id, found);
  return pack;
}

export function translateCatalog(catalog: CatalogData): void {
  const found = places();
  for (const section of catalog.sections) {
    section.title = titleIn(found, english(section).title);
    for (const entry of section.packs) {
      const source = english(entry);
      entry.english = source.title;
      entry.title = titleIn(found, source.title);
      if (source.subtitle) entry.subtitle = titleIn(found, source.subtitle);
    }
  }
}

export function translateDailyFlags(flags: DailyFlag[]): void {
  const found = places();
  for (const flag of flags) {
    const source = english(flag);
    flag.name = nameIn(found, flag.packID, source.name);
    flag.packTitle = titleIn(found, source.packTitle);
    if (source.note) flag.note = found?.notes[source.note] ?? source.note;
  }
}

/** The flag directory: `n` is the name in the chosen language, `e` always the English. */
export function translateDirectory(flags: { n: string; e?: string; p: string }[]): void {
  const found = places();
  for (const flag of flags) {
    flag.e ??= flag.n;
    flag.n = nameIn(found, flag.p, flag.e);
  }
}
