import { useColorScheme } from 'react-native';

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
}

const light: Palette = {
  background: '#F2F2F7',
  card: '#FFFFFF',
  text: '#000000',
  secondaryText: '#6B6B70',
  tertiaryText: '#AEAEB2',
  separator: '#E3E3E8',
  fill: '#E9E9EE',
  tint: '#296BC7',
  onTint: '#FFFFFF',
  success: '#29A05C',
  danger: '#D9453A',
  warning: '#F59E0B',
};

const dark: Palette = {
  background: '#000000',
  card: '#1C1C1E',
  text: '#FFFFFF',
  secondaryText: '#98989F',
  tertiaryText: '#5A5A5F',
  separator: '#38383A',
  fill: '#2C2C2E',
  tint: '#66A6F2',
  onTint: '#FFFFFF',
  success: '#34C26E',
  danger: '#FF5A4F',
  warning: '#FBBF24',
};

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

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
