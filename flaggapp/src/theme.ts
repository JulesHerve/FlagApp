import { useColorScheme } from 'react-native';

import { useAppStore } from '@/state/store';

/**
 * Flag Hunter's colours: Or (the one accent, for the main action, selection and the active
 * tab), Sable (text, the dark hero card, depth), Paper and White, a hairline and three greys.
 * Flag colour fields are the only other colour: everything else stays yellow, grey, white
 * and black.
 */
export const Tinctures = {
  or: '#FFD21E',
  /** A deeper yellow, for pixels and fills on top of Or. */
  orDeep: '#F2BF00',
  /** A pale yellow, for fills that grow towards Or (pennants in progress). */
  orPale: '#FFEC9E',
  sable: '#141312',
  paper: '#F6F5F4',
  white: '#FFFFFF',
  hairline: '#E6E4E1',
  grey300: '#D6D2CC',
  grey500: '#A39E98',
  grey700: '#615D59',
  // Older names, kept so share images and widgets read the same.
  argent: '#F6F5F4',
  field: '#F6F5F4',
  blush: '#FFF4C2',
  gules: '#FFD21E',
} as const;

export interface Palette {
  background: string;
  card: string;
  text: string;
  secondaryText: string;
  /** For icons and decoration only: too light for text. */
  tertiaryText: string;
  separator: string;
  fill: string;
  /** Accent text and icons: Sable in light mode, Or in dark. */
  tint: string;
  /** The accent fill: Or, behind Sable text (buttons, selection, the active tab). */
  tintFill: string;
  onTint: string;
  /** Text links. */
  link: string;
  /** The "Hard" grade. */
  hard: string;
  success: string;
  danger: string;
  warning: string;
  /** Behind a flag specimen. */
  specimen: string;
  /** Tags, the dark hero card and selected states: Sable in light mode, Paper in dark. */
  ink: string;
  onInk: string;
  /** A soft accent background. */
  blush: string;
  /** The bar at the top of each tab: Or with Sable text in light mode, Sable with Or text in dark. */
  bar: string;
  onBar: string;
}

const light: Palette = {
  background: Tinctures.paper,
  card: Tinctures.white,
  text: Tinctures.sable,
  secondaryText: Tinctures.grey700,
  tertiaryText: Tinctures.grey500,
  separator: Tinctures.hairline,
  fill: '#EFEDEA',
  tint: Tinctures.sable,
  tintFill: Tinctures.or,
  onTint: Tinctures.sable,
  link: Tinctures.sable,
  hard: Tinctures.grey700,
  success: Tinctures.sable,
  danger: '#B42318',
  warning: Tinctures.grey700,
  specimen: Tinctures.paper,
  ink: Tinctures.sable,
  onInk: Tinctures.white,
  blush: Tinctures.blush,
  bar: Tinctures.or,
  onBar: Tinctures.sable,
};

const dark: Palette = {
  background: Tinctures.sable,
  card: '#1F1E1C',
  text: Tinctures.paper,
  secondaryText: Tinctures.grey500,
  tertiaryText: Tinctures.grey700,
  separator: '#2E2C2A',
  fill: '#2A2826',
  tint: Tinctures.or,
  tintFill: Tinctures.or,
  onTint: Tinctures.sable,
  link: Tinctures.or,
  hard: Tinctures.grey700,
  success: Tinctures.or,
  danger: '#FF6B5E',
  warning: Tinctures.grey300,
  specimen: '#2A2826',
  ink: Tinctures.paper,
  onInk: Tinctures.sable,
  blush: '#3A3320',
  bar: Tinctures.sable,
  onBar: Tinctures.or,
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

/** A swatch: a background and the colour that reads on it. */
export interface Swatch {
  background: string;
  foreground: string;
}

/** The three swatches icon tiles cycle through: Or, Sable and Grey 300. */
export const SWATCHES: Swatch[] = [
  { background: Tinctures.or, foreground: Tinctures.sable },
  { background: Tinctures.sable, foreground: Tinctures.or },
  { background: Tinctures.grey300, foreground: Tinctures.sable },
];

/** A stable swatch for any id (a pack, a group): the same one every time. */
export function swatchFor(id: string): Swatch {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return SWATCHES[hash % SWATCHES.length];
}

/**
 * Bricolage Grotesque throughout: Display 700 (40/-1, headlines and numbers), Heading 700
 * (26/-0.6, card and section titles), Body 400 (16/24) and Eyebrow 600 (12, small labels in
 * sentence case). Custom fonts ignore fontWeight, so each weight is its own family. The
 * "mono" names are kept for the catalogue labels, now set in Bricolage too.
 */
export const Fonts = {
  display: 'BricolageGrotesque_700Bold',
  displayBold: 'BricolageGrotesque_700Bold',
  heavy: 'BricolageGrotesque_800ExtraBold',
  body: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
  mono: 'BricolageGrotesque_600SemiBold',
  monoBold: 'BricolageGrotesque_700Bold',
} as const;

/** The "atlas" map style: no base-map labels to give answers away. */
export const MapPalette = {
  ocean: '#E9E6E1',
  context: '#F6F5F4',
  region: '#FFFFFF',
  border: '#A39E98',
  correct: '#FFD21E',
  wrong: '#141312',
  selected: '#FFD21E',
};

/** The Atlas's dark map card. */
export const DarkMapPalette = {
  ocean: '#141312',
  context: '#1F1E1C',
  border: '#141312',
};
