import { useColorScheme } from 'react-native';

import { useAppStore } from '@/state/store';

/**
 * Niche Standard's colours, named for heraldic tinctures: Gules (the red accent), Sable (ink),
 * Argent and Field (the greys pages and specimens sit on) and Blush.
 */
export const Tinctures = {
  gules: '#D4371C',
  sable: '#121316',
  argent: '#ECEDEF',
  field: '#E3E5E9',
  blush: '#FBE4DE',
} as const;

export interface Palette {
  background: string;
  card: string;
  text: string;
  secondaryText: string;
  tertiaryText: string;
  separator: string;
  fill: string;
  /** Accent text and icons. */
  tint: string;
  /** Behind white text: filled buttons. Darker than tint where tint is too light for white. */
  tintFill: string;
  onTint: string;
  /** Accent text links on the page background (needs more contrast than on cards). */
  link: string;
  /** The "Hard" grade and other orange fills behind white text. */
  hard: string;
  success: string;
  danger: string;
  warning: string;
  /** Behind a flag specimen. */
  specimen: string;
  /** Tags, poles and selected chips: sable in light mode, argent in dark. */
  ink: string;
  onInk: string;
  /** A soft accent background. */
  blush: string;
}

const light: Palette = {
  background: Tinctures.field,
  card: '#FFFFFF',
  text: Tinctures.sable,
  secondaryText: '#5F626A',
  tertiaryText: '#9EA2A9',
  separator: '#E3E5E9',
  fill: Tinctures.argent,
  tint: Tinctures.gules,
  tintFill: Tinctures.gules,
  onTint: '#FFFFFF',
  link: '#B82E14',
  hard: '#C2410C',
  success: '#2B8A57',
  danger: '#B42318',
  warning: '#8F6410',
  specimen: Tinctures.argent,
  ink: Tinctures.sable,
  onInk: '#FFFFFF',
  blush: Tinctures.blush,
};

const dark: Palette = {
  background: Tinctures.sable,
  card: '#1E1F23',
  text: Tinctures.argent,
  secondaryText: '#A0A3AA',
  tertiaryText: '#62656D',
  separator: '#2E3035',
  fill: '#2A2C31',
  tint: '#E5502F',
  tintFill: '#C8402A',
  onTint: '#FFFFFF',
  link: '#F0684A',
  hard: '#C2410C',
  success: '#3DB273',
  danger: '#FF6B5E',
  warning: '#E3AE45',
  specimen: '#2A2C31',
  ink: Tinctures.argent,
  onInk: Tinctures.sable,
  blush: '#3A2420',
};

export type Appearance = 'system' | 'light' | 'dark';

/** Light or dark: the setting in Account, or the system's when it's left on System. */
export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const appearance = useAppStore((s) => s.appearance) ?? 'system';
  if (appearance !== 'system') return appearance;
  return system === 'dark' ? 'dark' : 'light';
}

export function usePalette(): Palette {
  return useScheme() === 'dark' ? dark : light;
}

/**
 * Bright accents, from the achievement groups: for category tiles, game modes and other
 * places that want colour. All read with ink (Tinctures.sable) text on top.
 */
export const Brights = {
  sun: '#FFD21E',
  coral: '#FF5A3C',
  sky: '#2BB5F7',
  lime: '#8BE33A',
  violet: '#A685F0',
  rose: '#FF6FAE',
  teal: '#2ED3B7',
  tangerine: '#FF9F1C',
} as const;

export const BRIGHT_LIST: string[] = Object.values(Brights);

/** A bright for each depth level (1 Known … 5 Singular), from sky to violet. */
export const LEVEL_BRIGHTS: Record<number, string> = {
  1: Brights.sky,
  2: Brights.lime,
  3: Brights.sun,
  4: Brights.coral,
  5: Brights.violet,
};

/** A stable bright for any id (a pack, a group): the same colour every time. */
export function brightFor(id: string): string {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return BRIGHT_LIST[hash % BRIGHT_LIST.length];
}

/**
 * Font families, loaded in the root layout: Bricolage Grotesque for display, Instrument Sans
 * for the interface and Azeret Mono for catalogue numbers and tags. Custom fonts ignore
 * fontWeight, so each weight is its own family.
 */
export const Fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_700Bold',
  body: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semibold: 'InstrumentSans_600SemiBold',
  bold: 'InstrumentSans_700Bold',
  mono: 'AzeretMono_500Medium',
  monoBold: 'AzeretMono_700Bold',
} as const;

/** The "atlas" map style: no base-map labels to give answers away. */
export const MapPalette = {
  ocean: '#CCE0F2',
  context: '#EDEBE3',
  region: '#F8F5ED',
  border: '#73737A',
  correct: '#29A05C',
  wrong: '#D9453A',
  selected: '#FF9500',
};
