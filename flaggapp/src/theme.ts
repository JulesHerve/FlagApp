import { useColorScheme } from 'react-native';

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
  tint: string;
  onTint: string;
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
  onTint: '#FFFFFF',
  success: '#2B8A57',
  danger: '#B42318',
  warning: '#C8901E',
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
  onTint: '#FFFFFF',
  success: '#3DB273',
  danger: '#FF6B5E',
  warning: '#E3AE45',
  specimen: '#2A2C31',
  ink: Tinctures.argent,
  onInk: Tinctures.sable,
  blush: '#3A2420',
};

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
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
