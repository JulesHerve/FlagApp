import type { NicheIndexData } from '@/data/types';
import { groupDigits, t } from '@/i18n';

/**
 * How niche a pack or flag is: its depth. Every flag has a depth from 0 (everyone has seen
 * it) to 100 (almost nobody has), set by tools/nicheness.json; the depth's band is its level
 * (Known, Regional, Niche, Deep cut, Singular). Packs are sold by level: the deeper the
 * level, the more niche its flags.
 */
export enum NicheLevel {
  Mainstream = 1,
  OffTheBeatenTrack = 2,
  Niche = 3,
  VeryNiche = 4,
  UltraNiche = 5,
}

export const NICHE_LEVELS = [
  NicheLevel.Mainstream,
  NicheLevel.OffTheBeatenTrack,
  NicheLevel.Niche,
  NicheLevel.VeryNiche,
  NicheLevel.UltraNiche,
];

export interface NicheLevelInfo {
  title: string;
  tagline: string;
  /** An icon name; see components/Icon. */
  icon: string;
  /** An accent named for a heraldic tincture: argent, or, azure, gules, purpure. */
  color: string;
}

export const NICHE_INFO: Record<NicheLevel, NicheLevelInfo> = {
  [NicheLevel.Mainstream]: {
    get title() { return t('Known'); },
    get tagline() { return t('Flags everyone has seen.'); },
    icon: 'people',
    color: '#7E848D',
  },
  [NicheLevel.OffTheBeatenTrack]: {
    get title() { return t('Regional'); },
    get tagline() { return t('Territories, famous states and flags from history.'); },
    icon: 'hiking',
    color: '#A87412',
  },
  [NicheLevel.Niche]: {
    get title() { return t('Niche'); },
    get tagline() { return t('Provinces and regions most people couldn\'t name.'); },
    icon: 'binoculars',
    color: '#3A6BC0',
  },
  [NicheLevel.VeryNiche]: {
    get title() { return t('Deep cut'); },
    get tagline() { return t('Deep cuts for true flag fans.'); },
    icon: 'magnifier',
    color: '#D4371C',
  },
  [NicheLevel.UltraNiche]: {
    get title() { return t('Singular'); },
    get tagline() { return t('Municipalities and micro-states. Almost nobody knows these.'); },
    icon: 'sparkleMagnifier',
    color: '#9558BA',
  },
};

/** Lowest score in a level; must match LEVEL_FLOORS in tools/build_packs.py. */
export const levelFloor = (level: NicheLevel) => (level - 1) * 20;

export function levelForScore(score: number): NicheLevel {
  return [...NICHE_LEVELS].reverse().find((level) => score >= levelFloor(level)) ?? NicheLevel.Mainstream;
}

export function levelFromNumber(level: number | undefined | null): NicheLevel {
  return NICHE_LEVELS.includes(level as NicheLevel) ? (level as NicheLevel) : NicheLevel.Mainstream;
}

export interface NicheEntry {
  score: number;
  /** 1 = most mainstream flag in the app; null for flags that aren't quizzed. */
  rank: number | null;
}

/** Every flag's nicheness score and rank, so stats can use them without loading every pack. */
export class NicheIndex {
  static readonly empty = new NicheIndex({ total: 0, flags: {} });

  constructor(private readonly data: NicheIndexData) {}

  /** Number of ranked flags. */
  get total(): number {
    return this.data.total;
  }

  get keys(): string[] {
    return Object.keys(this.data.flags);
  }

  /** Keyed "packID/regionID". */
  get(key: string): NicheEntry | null {
    const values = this.data.flags[key];
    if (!values) return null;
    return { score: values[0], rank: values[1] > 0 ? values[1] : null };
  }

  /** Whether a rank is among the `count` most niche flags. */
  isDeepCut(rank: number, count = DEEP_CUT_COUNT): boolean {
    return rank > this.total - count;
  }
}

/** Flags known at a level before it counts as reached. */
export const NICHE_THRESHOLD = 10;
/** The most niche flags in the app, whose knowers get the "Deep Cut" achievement. */
export const DEEP_CUT_COUNT = 100;

/** How niche the player's knowledge is: what they know at each level, and the most niche flag. */
export interface NicheProfile {
  /** Known (familiar or mastered) flags at each level. */
  known: Partial<Record<NicheLevel, number>>;
  /** Ranked flags at each level, across all packs. */
  totals: Partial<Record<NicheLevel, number>>;
  /** The most niche flag the player knows, "packID/regionID". */
  nichestKey: string | null;
  nichestScore: number | null;
  nichestRank: number | null;
  /** Known flags among the DEEP_CUT_COUNT most niche. */
  deepCuts: number;
}

/** `knownKeys` are the "packID/regionID" keys of flags at least "familiar". */
export function makeNicheProfile(knownKeys: Iterable<string>, index: NicheIndex): NicheProfile {
  const profile: NicheProfile = { known: {}, totals: {}, nichestKey: null, nichestScore: null, nichestRank: null, deepCuts: 0 };
  for (const key of index.keys) {
    const entry = index.get(key);
    if (entry?.rank != null) {
      const level = levelForScore(entry.score);
      profile.totals[level] = (profile.totals[level] ?? 0) + 1;
    }
  }
  for (const key of knownKeys) {
    const entry = index.get(key);
    if (!entry || entry.rank == null) continue;
    const level = levelForScore(entry.score);
    profile.known[level] = (profile.known[level] ?? 0) + 1;
    if (index.isDeepCut(entry.rank)) profile.deepCuts += 1;
    if (entry.rank > (profile.nichestRank ?? 0)) {
      profile.nichestKey = key;
      profile.nichestScore = entry.score;
      profile.nichestRank = entry.rank;
    }
  }
  return profile;
}

/** The deepest level where the player knows at least NICHE_THRESHOLD flags. */
export function reachedLevel(profile: NicheProfile): NicheLevel | null {
  return [...NICHE_LEVELS].reverse().find((level) => (profile.known[level] ?? 0) >= NICHE_THRESHOLD) ?? null;
}

export function profileTitle(profile: NicheProfile): string {
  switch (reachedLevel(profile)) {
    case null:
      return t('Flag Curious');
    case NicheLevel.Mainstream:
      return t('Flag Spotter');
    case NicheLevel.OffTheBeatenTrack:
      return t('Wanderer');
    case NicheLevel.Niche:
      return t('Niche Explorer');
    case NicheLevel.VeryNiche:
      return t('Deep Diver');
    case NicheLevel.UltraNiche:
      return t('Singular');
  }
}

export function nextGoal(profile: NicheProfile): string | null {
  const reached = reachedLevel(profile);
  const next = reached == null ? NicheLevel.Mainstream : reached + 1;
  if (next > NicheLevel.UltraNiche) return null;
  const remaining = NICHE_THRESHOLD - (profile.known[next as NicheLevel] ?? 0);
  return t.n('Know {n} more {title} flag to go deeper.', 'Know {n} more {title} flags to go deeper.', remaining, { title: NICHE_INFO[next as NicheLevel].title });
}

/** 2201 → "2,201", with the language's own separator. */
export const formatCount = (n: number) => groupDigits(n);

/** "#2,150 of 2,201 flags. More niche than 98% of the flags in the app." */
export function rankDescription(rank: number, total: number): string {
  const percentile = Math.round((rank / total) * 100);
  const position = t('#{rank} of {total} flags', { rank: formatCount(rank), total: formatCount(total) });
  if (percentile >= 95) return t('{position}. More niche than {percent}% of the flags in the app.', { position, percent: Math.min(percentile, 99) });
  if (percentile < 10) return t('{position}. One of the best-known flags.', { position });
  return t('{position}, from best-known to most niche.', { position });
}
