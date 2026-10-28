import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';

import { regionKey } from '@/data/regions';
import { toggleFavourite } from '@/services/activity';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

import { Icon } from './Icon';

export function FavouriteButton({ packID, regionID, size = 22 }: { packID: string; regionID: string; size?: number }) {
  const palette = usePalette();
  const isFavourite = useAppStore((s) => Boolean(s.favourites[regionKey(packID, regionID)]));
  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        toggleFavourite(packID, regionID);
      }}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
      accessibilityState={{ selected: isFavourite }}>
      <Icon name={isFavourite ? 'starFilled' : 'star'} size={size} color={isFavourite ? palette.tint : palette.secondaryText} />
    </Pressable>
  );
}
