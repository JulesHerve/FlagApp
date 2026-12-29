import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { ColourFieldCard } from '@/components/ColourField';
import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { NicheSummary } from '@/components/NicheViews';
import { AddToShelfButton } from '@/components/ShelfButton';
import { Mono } from '@/components/Specimen';
import { EmptyState, Section, Separator, ValueRow } from '@/components/ui';
import { closeScreen } from '@/components/navigation';
import { CloseButton } from '@/components/SheetButtons';
import { catalog, catalogEntry, findRegion, loadPack, regionKey } from '@/data/catalog';
import { directoryFlag, flagDirectory, flagShape, flagSignatures, packsWithFlag } from '@/data/directory';
import { FlagImage } from '@/components/FlagImage';
import { locale, t } from '@/i18n';
import { dexNumber } from '@/lib/directory';
import { formatCount } from '@/lib/niche';
import { flagRatio, lookalikes, placeOf, tincturesOf } from '@/lib/specimen';
import { Mastery, MASTERY_TITLES, masteryOf } from '@/lib/srs';
import { nativeChrome } from '@/lib/nativeChrome';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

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

  if (!pack || !region) return <EmptyState icon="info" title={t('Flag not found')} message={t('This flag couldn\'t be loaded.')} />;

  const asset = region.flag.asset;
  const entry = asset ? directoryFlag(asset) : undefined;
  const place = placeOf(pack.title, pack.english);
  const shape = asset ? flagShape(asset) : undefined;
  const signature = asset ? flagSignatures(asset) : null;
  const tinctures = signature ? tincturesOf(signature) : [];
  const similar = entry ? lookalikes(entry, flagDirectory, flagSignatures, 4) : [];
  const number = region.nicheRank ? dexNumber({ k: region.nicheRank }) : null;
  // Every pack this flag is in (one image, shared by several packs), this one first.
  const packs = [pack.id, ...packsWithFlag(asset).filter((id) => id !== pack.id)]
    .map((id) => catalogEntry(id))
    .filter((e): e is NonNullable<typeof e> => e != null);
  const openPack = (id: string) => {
    if (router.canDismiss()) router.dismissAll();
    router.navigate({ pathname: '/learn/pack/[id]', params: { id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      {nativeChrome && (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="square.and.arrow.up"
            accessibilityLabel={t('Share this flag')}
            onPress={() => router.push({ pathname: '/share-flag', params: { packId: pack.id, regionId: region.id } })}
          />
        </Stack.Toolbar>
      )}
      <CloseButton />
      <Stack.Screen
        options={nativeChrome ? { headerTitle: () => <Mono>{number ?? ''}</Mono> } : {
          headerTitle: () => <Mono>{number ?? ''}</Mono>,
          headerLeft: () => (
            <Pressable onPress={closeScreen} accessibilityRole="button" accessibilityLabel={t('Close')} hitSlop={10} style={[styles.headerButton, { backgroundColor: palette.card, borderColor: palette.separator }]}>
              <Icon name="xmark" size={14} color={palette.text} />
            </Pressable>
          ),
          headerRight: () => (
            <Pressable
              onPress={() => router.push({ pathname: '/share-flag', params: { packId: pack.id, regionId: region.id } })}
              accessibilityRole="button"
              accessibilityLabel={t('Share this flag')}
              hitSlop={10}
              style={[styles.headerButton, { backgroundColor: palette.card, borderColor: palette.separator }]}>
              <Icon name="share" size={16} color={palette.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
        {/* The card grows into place, as if lifted from the list or Today. */}
        <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(160)}>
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

        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(60).duration(200)} style={[styles.stats, { borderColor: palette.separator }]}>
          <Stat label={t('Depth')} value={region.niche != null ? String(Math.round(region.niche)) : '–'} />
          <Stat label={t('Ratio')} value={shape ? flagRatio(shape[0], shape[1]) : '–'} border />
          <Stat label={t('Rank')} value={region.nicheRank ? `#${formatCount(region.nicheRank)}` : '–'} border />
        </Animated.View>

        {region.note ? <Text style={[styles.body, { color: palette.text }]}>{region.note}</Text> : null}
        {region.aliases?.length ? (
          <Text style={[styles.body, { color: palette.secondaryText }]}>{t('Also known as {names}.', { names: region.aliases.slice(0, 4).join(', ') })}</Text>
        ) : null}

        {tinctures.length > 0 && (
          <View style={styles.tinctureRow}>
            <Mono>{t('Tinctures')}</Mono>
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
          <Section header={t('Easily confused with')} plain>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {similar.map((flag) => (
                <FlagCard key={flag.a} flag={flag} width={140} onPress={() => router.push({ pathname: '/region', params: { packId: flag.p, regionId: flag.r } })} />
              ))}
            </ScrollView>
          </Section>
        )}

        <Section
          header={t('Your progress')}
          footer={record && !record.typed && masteryOf(record) === Mastery.Familiar ? t('Type its name in Type the Name to master it.') : undefined}>
          <ValueRow label={t('Status')} value={MASTERY_TITLES[masteryOf(record)]} />
          {record && (
            <>
              <Separator />
              <ValueRow label={t('Correct')} value={String(record.correct)} />
              <Separator />
              <ValueRow label={t('Missed')} value={String(record.incorrect)} />
              <Separator />
              <ValueRow label={t('Next review')} value={new Date(record.due).toLocaleDateString(locale())} />
            </>
          )}
        </Section>

        <Text style={[styles.source, { color: palette.secondaryText }]}>{pack.title}</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: palette.background }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.packs} style={{ marginHorizontal: -16 }}>
          {packs.map((entry) => (
            <Pressable
              key={entry.id}
              onPress={() => openPack(entry.id)}
              accessibilityRole="button"
              accessibilityLabel={t('Open the pack {title}', { title: entry.title })}
              style={({ pressed }) => [styles.packButton, { backgroundColor: palette.card, borderColor: palette.separator, opacity: pressed ? 0.6 : 1 }]}>
              {entry.countryFlag ? <FlagImage flag={{ asset: entry.countryFlag }} width={24} height={16} cornerRadius={1} /> : <Icon name="books" size={14} color={palette.text} />}
              <Text style={{ fontFamily: Fonts.semibold, fontSize: 13, color: palette.text, flexShrink: 0 }}>{entry.title}</Text>
              <Icon name="chevronRight" size={11} color={palette.tertiaryText} />
            </Pressable>
          ))}
        </ScrollView>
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
  footer: { paddingHorizontal: 16, paddingTop: 10, gap: 10 },
  packs: { gap: 8, paddingHorizontal: 16 },
  packButton: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, paddingLeft: 10, paddingRight: 12, paddingVertical: 8, flexShrink: 0 },
  source: { fontFamily: Fonts.body, fontSize: 12, textAlign: 'center' },
});
