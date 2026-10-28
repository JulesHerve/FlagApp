import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FavouriteButton } from '@/components/FavouriteButton';
import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { NicheSummary } from '@/components/NicheViews';
import { PackMap } from '@/components/PackMap';
import { Display, LevelTag, Mono, SpecimenCard } from '@/components/Specimen';
import { Button, EmptyState, Row, Section, Separator, ValueRow } from '@/components/ui';
import { catalog, findRegion, loadPack, regionKey, showsMap } from '@/data/catalog';
import { directoryFlag, flagDirectory, flagShape, flagSignatures } from '@/data/locker';
import { dexNumber, type Catch } from '@/lib/locker';
import { formatCount } from '@/lib/niche';
import { flagRatio, lookalikes, placeOf, tincturesOf } from '@/lib/specimen';
import { MASTERY_TITLES, masteryOf } from '@/lib/srs';
import { useAppStore } from '@/state/store';
import { Fonts, MapPalette, usePalette } from '@/theme';

/** A flag's catalogue page: the specimen, its depth, proportions, tinctures, lookalikes and your progress. */
export default function RegionScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { packId, regionId } = useLocalSearchParams<{ packId: string; regionId: string }>();
  const pack = loadPack(packId);
  const region = findRegion(packId, regionId);
  const record = useAppStore((s) => s.reviews[regionKey(packId, regionId)]);
  const catches = useAppStore((s) => s.catches);

  if (!pack || !region) return <EmptyState icon="info" title="Flag not found" message="This flag couldn't be loaded." />;

  const asset = region.flag.asset;
  const entry = asset ? directoryFlag(asset) : undefined;
  const place = placeOf(pack.title);
  const shape = asset ? flagShape(asset) : undefined;
  const signature = asset ? flagSignatures(asset) : null;
  const tinctures = signature ? tincturesOf(signature) : [];
  const similar = entry ? lookalikes(entry, flagDirectory, flagSignatures, 4) : [];
  const number = region.nicheRank ? dexNumber({ k: region.nicheRank }) : null;

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <Stack.Screen
        options={{
          headerTitle: () => <Mono>{number?.toUpperCase() ?? ''}</Mono>,
          headerLeft: () => (
            <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} style={[styles.headerButton, { backgroundColor: palette.card }]}>
              <Icon name="xmark" size={14} color={palette.text} />
            </Pressable>
          ),
          headerRight: () => (
            <View style={[styles.headerButton, { backgroundColor: palette.card }]}>
              <FavouriteButton packID={pack.id} regionID={region.id} size={18} />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
        <SpecimenCard asset={region.flag} height={230} tag={region.niche != null ? <LevelTag score={region.niche} /> : undefined} />

        <View style={{ gap: 2 }}>
          <Display style={{ fontSize: 34 }}>{region.name}</Display>
          <Text style={[styles.subtitle, { color: palette.secondaryText }]}>
            {[place.kind, place.country, region.localName].filter(Boolean).join(' · ')}
          </Text>
        </View>

        <View style={[styles.stats, { borderColor: palette.separator }]}>
          <Stat label="DEPTH" value={region.niche != null ? String(Math.round(region.niche)) : '–'} />
          <Stat label="RATIO" value={shape ? flagRatio(shape[0], shape[1]) : '–'} border />
          <Stat label="RANK" value={region.nicheRank ? `#${formatCount(region.nicheRank)}` : '–'} border />
        </View>

        {region.note ? <Text style={[styles.body, { color: palette.text }]}>{region.note}</Text> : null}
        {region.aliases?.length ? (
          <Text style={[styles.body, { color: palette.secondaryText }]}>Also known as {region.aliases.slice(0, 4).join(', ')}.</Text>
        ) : null}

        {tinctures.length > 0 && (
          <View style={{ gap: 8 }}>
            <Mono>TINCTURES</Mono>
            <View style={styles.tinctures}>
              {tinctures.map((tincture) => (
                <View key={tincture.name} style={[styles.tincture, { backgroundColor: palette.card, borderColor: palette.separator }]}>
                  <View style={[styles.swatch, { backgroundColor: tincture.swatch, borderColor: palette.separator }]} />
                  <Text style={{ fontFamily: Fonts.semibold, fontSize: 13, color: palette.text }}>{tincture.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {region.niche != null && (
          <Section header="Depth">
            <View style={{ padding: 16 }}>
              <NicheSummary score={region.niche} rank={region.nicheRank} total={catalog.rankedFlags} />
            </View>
          </Section>
        )}

        {similar.length > 0 && (
          <Section header="Easily confused with" plain>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {similar.map((flag) => (
                <FlagCard key={flag.a} flag={flag} width={140} onPress={() => router.push({ pathname: '/region', params: { packId: flag.p, regionId: flag.r } })} />
              ))}
            </ScrollView>
          </Section>
        )}

        <Section header="Your progress">
          <ValueRow label="Status" value={MASTERY_TITLES[masteryOf(record)]} />
          {record && (
            <>
              <Separator />
              <ValueRow label="Correct" value={String(record.correct)} />
              <Separator />
              <ValueRow label="Missed" value={String(record.incorrect)} />
              <Separator />
              <ValueRow label="Next review" value={new Date(record.due).toLocaleDateString()} />
            </>
          )}
        </Section>

        <ShelfSection asset={asset} catches={Object.values(catches)} />

        {showsMap(pack) && (
          <Section header="On the map">
            <PackMap
              pack={pack}
              style={{ height: 240 }}
              focus={region}
              fill={(r) => (r.id === region.id ? MapPalette.selected : MapPalette.region)}
            />
          </Section>
        )}
        <Text style={[styles.source, { color: palette.tertiaryText }]}>{pack.title}</Text>
      </ScrollView>

      {entry && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: palette.background }]}>
          <Button title="Spot it" icon="camera" onPress={() => router.push({ pathname: '/catch-flag', params: { asset: entry.a } })} />
        </View>
      )}
    </View>
  );
}

function Stat({ label, value, border }: { label: string; value: string; border?: boolean }) {
  const palette = usePalette();
  return (
    <View style={[styles.stat, border && { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: palette.separator }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Mono style={{ fontSize: 10 }}>{label}</Mono>
      <Text style={{ fontFamily: Fonts.display, fontSize: 22, color: palette.text }}>{value}</Text>
    </View>
  );
}

/** Whether this flag is on the Shelf, with a way to spot it. */
function ShelfSection({ asset, catches }: { asset: string | undefined; catches: Catch[] }) {
  if (!asset || !directoryFlag(asset)) return null;
  const mine = catches.filter((item) => item.asset === asset).sort((a, b) => b.caughtAt - a.caughtAt);
  const latest = mine[0];
  return (
    <Section header="Shelf" footer={latest ? undefined : 'Seen this flag in real life? Photograph it to put it on your shelf.'}>
      {latest ? (
        <Row
          icon="shelf"
          title={`Spotted ${mine.length === 1 ? 'once' : `${mine.length} times`}`}
          subtitle={`Last on ${new Date(latest.caughtAt).toLocaleDateString()}${latest.place ? ` in ${latest.place}` : ''}`}
          chevron
          onPress={() => {
            router.dismissAll();
            router.navigate({ pathname: '/shelf/catch/[id]', params: { id: latest.id } });
          }}
        />
      ) : (
        <Row icon="camera" title="Not on your shelf yet" />
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32, gap: 16 },
  headerButton: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  subtitle: { fontFamily: Fonts.body, fontSize: 15 },
  stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 12 },
  stat: { flex: 1, gap: 4, paddingHorizontal: 12 },
  body: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23 },
  tinctures: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tincture: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 12, paddingVertical: 6, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: StyleSheet.hairlineWidth },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  source: { fontFamily: Fonts.body, fontSize: 12, textAlign: 'center' },
});
