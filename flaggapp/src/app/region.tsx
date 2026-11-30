import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, useReducedMotion, ZoomIn } from 'react-native-reanimated';

import { ColourFieldCard } from '@/components/ColourField';
import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { NicheSummary } from '@/components/NicheViews';
import { PackMap } from '@/components/PackMap';
import { AddToShelfButton } from '@/components/ShelfButton';
import { Mono } from '@/components/Specimen';
import { EmptyState, Section, Separator, ValueRow } from '@/components/ui';
import { CloseButton } from '@/components/SheetButtons';
import { catalog, findRegion, loadPack, regionKey, showsMap } from '@/data/catalog';
import { directoryFlag, flagDirectory, flagShape, flagSignatures } from '@/data/directory';
import { dexNumber } from '@/lib/directory';
import { formatCount } from '@/lib/niche';
import { flagRatio, lookalikes, placeOf, tincturesOf } from '@/lib/specimen';
import { MASTERY_TITLES, masteryOf } from '@/lib/srs';
import { nativeChrome } from '@/lib/nativeChrome';
import { useAppStore } from '@/state/store';
import { Fonts, MapPalette, usePalette } from '@/theme';

/** A flag's catalogue page: the flag on its colour field, its depth, proportions, tinctures, lookalikes and your progress. */
export default function RegionScreen() {
  const palette = usePalette();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { packId, regionId } = useLocalSearchParams<{ packId: string; regionId: string }>();
  const pack = loadPack(packId);
  const region = findRegion(packId, regionId);
  const record = useAppStore((s) => s.reviews[regionKey(packId, regionId)]);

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
      {nativeChrome && (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="square.and.arrow.up"
            accessibilityLabel="Share this flag"
            onPress={() => router.push({ pathname: '/share-flag', params: { packId: pack.id, regionId: region.id } })}
          />
        </Stack.Toolbar>
      )}
      <CloseButton />
      <Stack.Screen
        options={nativeChrome ? { headerTitle: () => <Mono>{number ?? ''}</Mono> } : {
          headerTitle: () => <Mono>{number ?? ''}</Mono>,
          headerLeft: () => (
            <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} style={[styles.headerButton, { backgroundColor: palette.card, borderColor: palette.separator }]}>
              <Icon name="xmark" size={14} color={palette.text} />
            </Pressable>
          ),
          headerRight: () => (
            <Pressable
              onPress={() => router.push({ pathname: '/share-flag', params: { packId: pack.id, regionId: region.id } })}
              accessibilityRole="button"
              accessibilityLabel="Share this flag"
              hitSlop={10}
              style={[styles.headerButton, { backgroundColor: palette.card, borderColor: palette.separator }]}>
              <Icon name="share" size={16} color={palette.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
        {/* The card grows into place, as if lifted from the list or Today. */}
        <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(16).stiffness(180)}>
        <ColourFieldCard
          flag={region.flag}
          name={region.name}
          place={[place.kind, place.country, region.localName].filter(Boolean).join(' · ')}
          number={number ?? undefined}
          score={region.niche}
          percentile={region.nicheRank && catalog.rankedFlags
            ? Math.min(99, Math.max(1, Math.round((region.nicheRank / catalog.rankedFlags) * 100)))
            : null}
          width={Math.min(windowWidth, 700) - 32}
          fieldHeight={Math.round((Math.min(windowWidth, 700) - 32) * 0.7)}
        />
        </Animated.View>

        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(120).duration(320)} style={[styles.stats, { borderColor: palette.separator }]}>
          <Stat label="Depth" value={region.niche != null ? String(Math.round(region.niche)) : '–'} />
          <Stat label="Ratio" value={shape ? flagRatio(shape[0], shape[1]) : '–'} border />
          <Stat label="Rank" value={region.nicheRank ? `#${formatCount(region.nicheRank)}` : '–'} border />
        </Animated.View>

        {region.note ? <Text style={[styles.body, { color: palette.text }]}>{region.note}</Text> : null}
        {region.aliases?.length ? (
          <Text style={[styles.body, { color: palette.secondaryText }]}>Also known as {region.aliases.slice(0, 4).join(', ')}.</Text>
        ) : null}

        {tinctures.length > 0 && (
          <View style={styles.tinctureRow}>
            <Mono>Tinctures</Mono>
            <View style={styles.tinctures}>
              {tinctures.map((tincture) => (
                <View key={tincture.name} style={[styles.tincture, { backgroundColor: palette.card, borderColor: palette.separator }]}>
                  <View style={[styles.swatch, { backgroundColor: tincture.swatch, borderColor: palette.separator }]} />
                  <Text style={{ fontFamily: Fonts.semibold, fontSize: 14, color: palette.text }}>{tincture.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {region.niche != null && (
          <Section>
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
        <Text style={[styles.source, { color: palette.secondaryText }]}>{pack.title}</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: palette.background }]}>
        <AddToShelfButton packID={pack.id} regionID={region.id} prominent />
      </View>
    </View>
  );
}

function Stat({ label, value, border }: { label: string; value: string; border?: boolean }) {
  const palette = usePalette();
  return (
    <View style={[styles.stat, border && { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: palette.separator }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Mono>{label}</Mono>
      <Text style={{ fontFamily: Fonts.bold, fontSize: 22, color: palette.text }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32, gap: 16 },
  headerButton: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tinctureRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 12 },
  stat: { flex: 1, gap: 4, paddingHorizontal: 12 },
  body: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23 },
  tinctures: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tincture: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 12, paddingVertical: 6, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: StyleSheet.hairlineWidth },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  source: { fontFamily: Fonts.body, fontSize: 12, textAlign: 'center' },
});
