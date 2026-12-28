/** Shapes of the JSON files written by tools/build_packs.py into assets/packs. */

/** Where a region's flag image comes from. An empty object means it has no flag. */
export interface FlagSource {
  /** A bundled PNG, "<Folder>/<PlaceName>", e.g. "Countries/AntiguaAndBarbuda". */
  asset?: string;
  /** A file on Wikimedia Commons, e.g. "Flag of Tokyo Metropolis.svg". */
  commons?: string;
  /** A Wikidata item whose current "flag image" (P41) is looked up at runtime. */
  wikidata?: string;
}

export interface RegionData {
  id: string;
  name: string;
  aliases?: string[];
  /** Right answers that aren't shown: the English names, in other languages. */
  answers?: string[];
  localName?: string;
  /** 1 = famous, 2 = medium, 3 = obscure. */
  difficulty: number;
  flag: FlagSource;
  /** [latitude, longitude] of a point inside the region, used for markers. */
  label?: [number, number] | null;
  /** Polygons → rings → flat [lon, lat, lon, lat, …]. The first ring is the outline; the rest are holes. */
  polygons: number[][][];
  wikidata?: string;
  note?: string;
  /** Too small to tap reliably, so it also gets a marker dot. */
  marker?: boolean;
  /** Its flag can't identify it (e.g. it officially uses its parent country's flag). */
  excludeFromQuiz?: boolean;
  /** Nicheness score, 0 (everyone knows this flag) to 100 (almost nobody does). */
  niche?: number;
  /** Position among all flags in the app, from 1 = most mainstream. */
  nicheRank?: number;
  /** In a mixed round (the daily challenge), the pack and region this flag really belongs to. */
  sourcePackID?: string;
  sourceRegionID?: string;
}

export interface PackData {
  id: string;
  version: number;
  title: string;
  /** The title in English, in any language. */
  english?: string;
  subtitle?: string;
  category: string;
  /** Nicheness level, 1-5. */
  level?: number;
  group?: string;
  country?: string;
  camera: {
    /** [latitude, longitude] */
    center: [number, number];
    /** [latitudeDelta, longitudeDelta] */
    span: [number, number];
  };
  ignoredWords: string[];
  /** False for packs without boundaries: no map and no map mode. */
  hasMap?: boolean;
  disputedNote?: string;
  /** Caveat about the pack's flags, e.g. when divisions have no official flags. */
  flagNote?: string;
  attribution: string[];
  regions: RegionData[];
}

export interface CatalogEntry {
  id: string;
  title: string;
  /** The title in English, in any language. */
  english?: string;
  subtitle?: string;
  country?: string;
  /** Bundled flag of `country`, used as the pack's icon. */
  countryFlag?: string;
  regionCount?: number;
  available: boolean;
  niche?: number;
  level?: number;
  hasMap?: boolean;
}

export interface CatalogSection {
  id: string;
  title: string;
  /** An SF Symbol name; see components/Icon. */
  symbol: string;
  packs: CatalogEntry[];
}

export interface CatalogData {
  version: number;
  /** Number of distinct flags ranked by nicheness. */
  rankedFlags?: number;
  sections: CatalogSection[];
}

/** One entry of flag-of-the-day.json. */
export interface DailyFlag {
  name: string;
  asset: string;
  packID: string;
  regionID: string;
  packTitle: string;
  note?: string;
  niche?: number;
  nicheRank?: number;
}

/** niche.json: every flag's [score, rank] keyed "packID/regionID" (rank 0 = not ranked). */
export interface NicheIndexData {
  total: number;
  flags: Record<string, [number, number]>;
}
