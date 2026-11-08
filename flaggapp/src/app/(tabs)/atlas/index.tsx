import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { MasteryLegend } from '@/components/MasteryLegend';
import { PackMap } from '@/components/PackMap';
import { Chip, Mono } from '@/components/Specimen';
import { Button, Caption, ProgressBar } from '@/components/ui';
import { catalog, loadPack, showsMap } from '@/data/catalog';
import { ATLAS_TIERS, atlasPacks, learnedByPack, packsByLearned, type AtlasTier } from '@/lib/atlas';
import { placeOf } from '@/lib/specimen';
import { Mastery, MASTERY_COLORS } from '@/lib/srs';
import { usePackMastery } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

const tiers = atlasPacks(catalog);
const COLUMNS = 3;
const GAP = 10;

/** The Atlas: maps coloured by the flags you've learned, from countries down to towns. */
export default function AtlasScreen() {
  const palette = usePalette();
  const reviews = useAppStore((s) => s.reviews);
  const [tier, setTier] = useState<AtlasTier>('countries');
  const [chosen, setChosen] = useState<Partial<Record<AtlasTier, string>>>({});

  const learned = learnedByPack(Object.values(reviews));
  const entries = packsByLearned(tiers[tier], learned);
  const packID = chosen[tier] ?? entries[0]?.id;
  const totalLearned = tiers[tier].reduce((sum, entry) => sum + (learned[entry.id] ?? 0), 0);
  const totalFlags = tiers[tier].reduce((sum, entry) => sum + (entry.regionCount ?? 0), 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
      <View style={styles.depthHeader}>
        <Mono>ZOOM LEVEL</Mono>
        <Text style={{ fontFamily: Fonts.body, fontSize: 12, color: palette.secondaryText }}>
          {totalLearned} of {totalFlags} learned
        </Text>
      </View>
      <View style={styles.tierRow}>
        {ATLAS_TIERS.map((item) => (
          <Chip key={item.id} label={item.title} selected={item.id === tier} onPress={() => setTier(item.id)} style={{ flexGrow: 1, justifyContent: 'center' }} />
        ))}
      </View>

      {tier !== 'countries' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.packChips} style={styles.packScroll}>
          {entries.map((entry) => {
            const place = placeOf(entry.title);
            const count = learned[entry.id] ?? 0;
            return (
              <Chip
                key={entry.id}
                label={`${place.country ?? entry.title}${count ? ` · ${count}` : ''}`}
                selected={entry.id === packID}
                onPress={() => setChosen({ ...chosen, [tier]: entry.id })}
              />
            );
          })}
        </ScrollView>
      )}
      {tier === 'countries' && entries.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.packChips} style={styles.packScroll}>
          {entries.map((entry) => (
            <Chip key={entry.id} label={entry.title} selected={entry.id === packID} onPress={() => setChosen({ ...chosen, [tier]: entry.id })} />
          ))}
        </ScrollView>
      )}

      {packID ? <PackAtlas key={packID} packID={packID} /> : <Caption>No maps at this level yet.</Caption>}
    </ScrollView>
  );
}

/** One pack's map, coloured by mastery, and the flags you've learned in it. */
function PackAtlas({ packID }: { packID: string }) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const pack = loadPack(packID);
  const mastery = usePackMastery(packID);
  if (!pack) return null;

  const counts = { [Mastery.New]: 0, [Mastery.Learning]: 0, [Mastery.Familiar]: 0, [Mastery.Mastered]: 0 } as Record<Mastery, number>;
  for (const region of pack.regions) counts[mastery[region.id] ?? Mastery.New] += 1;
  const learnedRegions = pack.regions.filter((region) => (mastery[region.id] ?? Mastery.New) >= Mastery.Familiar);
  const tileWidth = (Math.min(width, 700) - 32 - GAP * (COLUMNS - 1)) / COLUMNS;
  const openRegion = (regionId: string) => router.push({ pathname: '/region', params: { packId: pack.id, regionId } });

  return (
    <View style={{ gap: 14 }}>
      <View style={[styles.mapCard, { backgroundColor: palette.card }]}>
        <View style={styles.mapHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.packTitle, { color: palette.text }]} numberOfLines={1}>{pack.title}</Text>
            <Mono>{`${learnedRegions.length} / ${pack.regions.length} LEARNED`}</Mono>
          </View>
        </View>
        <ProgressBar value={pack.regions.length ? learnedRegions.length / pack.regions.length : 0} color={palette.tint} style={{ marginHorizontal: 14 }} />
        {showsMap(pack) && (
          <PackMap
            pack={pack}
            style={{ height: 300, marginTop: 10 }}
            fill={(region) => MASTERY_COLORS[mastery[region.id] ?? Mastery.New]}
            onTapRegion={(region) => region && openRegion(region.id)}
          />
        )}
        <MasteryLegend counts={counts} />
      </View>

      <View style={styles.learnedHeader}>
        <Text style={[styles.heading, { color: palette.text }]}>Flags you know</Text>
        <Mono>{`${learnedRegions.length} FLAG${learnedRegions.length === 1 ? '' : 'S'}`}</Mono>
      </View>
      {learnedRegions.length === 0 ? (
        <View style={{ gap: 10 }}>
          <Caption>None yet. Flags show up here once you know them (after a few right answers).</Caption>
        </View>
      ) : (
        <View style={styles.grid}>
          {learnedRegions.map((region) => (
            <Pressable
              key={region.id}
              onPress={() => openRegion(region.id)}
              accessibilityRole="button"
              accessibilityLabel={region.name}
              style={({ pressed }) => [{ width: tileWidth, opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.tile, { height: tileWidth * 0.75, backgroundColor: palette.card }]}>
                <FlagImage flag={region.flag} width={tileWidth - 22} height={tileWidth * 0.75 - 22} cornerRadius={2} />
              </View>
              <Text style={[styles.tileName, { color: palette.text }]} numberOfLines={1}>{region.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Button title={`Learn ${pack.title}`} icon="learn" kind="bordered" onPress={() => router.push({ pathname: '/learn/pack/[id]', params: { id: pack.id } })} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 12 },
  depthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tierRow: { flexDirection: 'row', gap: 8 },
  packScroll: { marginHorizontal: -16 },
  packChips: { gap: 8, paddingHorizontal: 16 },
  mapCard: { borderRadius: 22, overflow: 'hidden', paddingTop: 14, gap: 8 },
  mapHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  packTitle: { fontFamily: Fonts.displayBold, fontSize: 20 },
  learnedHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  heading: { fontFamily: Fonts.displayBold, fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileName: { fontFamily: Fonts.semibold, fontSize: 12, marginTop: 6, marginLeft: 2 },
});
