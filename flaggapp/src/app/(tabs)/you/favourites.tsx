import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { FlagTile } from '@/components/FlagTile';
import { Button, EmptyState, Screen, Section } from '@/components/ui';
import { findRegion, loadPack, type Region } from '@/data/catalog';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

/** Starred flags, grouped by pack, each group with a Practise button. */
export default function FavouritesScreen() {
  const palette = usePalette();
  const favourites = useAppStore((s) => s.favourites);

  const groups = new Map<string, Region[]>();
  for (const favourite of Object.values(favourites).sort((a, b) => a.createdAt - b.createdAt)) {
    const region = findRegion(favourite.packID, favourite.regionID);
    if (region) groups.set(favourite.packID, [...(groups.get(favourite.packID) ?? []), region]);
  }

  if (groups.size === 0) {
    return (
      <Screen>
        <EmptyState icon="star" title="No favourites yet" message="Tap the star on any flag to save it here and practise just those." />
      </Screen>
    );
  }

  return (
    <Screen>
      {[...groups.entries()].map(([packID, regions]) => {
        const pack = loadPack(packID);
        if (!pack) return null;
        return (
          <Section
            key={packID}
            header={
              <View style={styles.header}>
                <Text style={{ color: palette.secondaryText, fontSize: 13, flex: 1, marginLeft: 12 }} numberOfLines={1}>
                  {pack.title.toUpperCase()}
                </Text>
                <Button
                  title="Practise"
                  icon="flag"
                  size="small"
                  kind="bordered"
                  onPress={() => router.push({ pathname: '/quiz-setup', params: { packId: packID, mode: 'flagToName', favourites: '1' } })}
                />
              </View>
            }>
            <View style={styles.grid}>
              {regions.map((region) => (
                <FlagTile
                  key={region.id}
                  region={region}
                  onPress={() => router.push({ pathname: '/region', params: { packId: packID, regionId: region.id } })}
                />
              ))}
            </View>
          </Section>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 6, gap: 4 },
});
