import { Pressable } from 'react-native';

import { regionKey } from '@/data/regions';
import { t } from '@/i18n';
import { haptics } from '@/lib/haptics';
import { toggleFavourite } from '@/services/activity';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

import { Icon } from './Icon';
import { Button } from './ui';

export const useOnShelf = (packID: string, regionID: string) => useAppStore((s) => Boolean(s.favourites[regionKey(packID, regionID)]));

function toggle(packID: string, regionID: string) {
  haptics.success();
  toggleFavourite(packID, regionID);
}

/** A small "+" / "✓" button that adds a flag to your favourites or removes it. */
export function ShelfButton({ packID, regionID, size = 22 }: { packID: string; regionID: string; size?: number }) {
  const palette = usePalette();
  const onShelf = useOnShelf(packID, regionID);
  return (
    <Pressable
      onPress={() => toggle(packID, regionID)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={onShelf ? t('Remove from favourites') : t('Add to favourites')}
      accessibilityState={{ selected: onShelf }}>
      <Icon name={onShelf ? 'heartFill' : 'heart'} size={size} color={onShelf ? palette.text : palette.secondaryText} />
    </Pressable>
  );
}

/** The big "Add to favourites" button, as on Today and a flag's page. */
export function AddToShelfButton({ packID, regionID, style, prominent }: {
  packID: string;
  regionID: string;
  style?: Parameters<typeof Button>[0]['style'];
  /** Or, as the main action (a flag's page); otherwise white with a hairline (Today). */
  prominent?: boolean;
}) {
  const onShelf = useOnShelf(packID, regionID);
  return (
    <Button
      title={onShelf ? t('In your favourites') : t('Add to favourites')}
      icon={onShelf ? 'heartFill' : 'heart'}
      kind={prominent && !onShelf ? 'prominent' : 'bordered'}
      onPress={() => toggle(packID, regionID)}
      style={style}
    />
  );
}
