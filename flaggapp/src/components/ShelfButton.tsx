import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';

import { regionKey } from '@/data/regions';
import { toggleFavourite } from '@/services/activity';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

import { Icon } from './Icon';
import { Button } from './ui';

export const useOnShelf = (packID: string, regionID: string) => useAppStore((s) => Boolean(s.favourites[regionKey(packID, regionID)]));

function toggle(packID: string, regionID: string) {
  void Haptics.selectionAsync().catch(() => {});
  toggleFavourite(packID, regionID);
}

/** A small "+" / "✓" button that puts a flag on the shelf or takes it off. */
export function ShelfButton({ packID, regionID, size = 22 }: { packID: string; regionID: string; size?: number }) {
  const palette = usePalette();
  const onShelf = useOnShelf(packID, regionID);
  return (
    <Pressable
      onPress={() => toggle(packID, regionID)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={onShelf ? 'Remove from shelf' : 'Add to shelf'}
      accessibilityState={{ selected: onShelf }}>
      <Icon name={onShelf ? 'checkmarkCircle' : 'plusCircle'} size={size} color={onShelf ? palette.tint : palette.secondaryText} />
    </Pressable>
  );
}

/** The big "Add to shelf" button, as on Today and a flag's page. */
export function AddToShelfButton({ packID, regionID, style }: { packID: string; regionID: string; style?: Parameters<typeof Button>[0]['style'] }) {
  const palette = usePalette();
  const onShelf = useOnShelf(packID, regionID);
  return (
    <Button
      title={onShelf ? 'On your shelf' : 'Add to shelf'}
      icon={onShelf ? 'checkmark' : 'plus'}
      kind={onShelf ? 'bordered' : 'prominent'}
      color={onShelf ? palette.ink : undefined}
      onPress={() => toggle(packID, regionID)}
      style={style}
    />
  );
}
