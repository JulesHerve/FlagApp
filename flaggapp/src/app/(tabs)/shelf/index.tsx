import { router, Stack } from 'expo-router';
import { Pressable, Share, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { NicheBadge } from '@/components/NicheViews';
import { ProfileButton } from '@/components/ProfileButton';
import { DepthBar, DepthTag, Mono } from '@/components/Specimen';
import { Button, ProgressBar, Screen, Section, Separator } from '@/components/ui';
import { flagDirectory, shelfFlags } from '@/data/directory';
import { shelfDepth, shelfSummary } from '@/lib/directory';
import { formatCount, NICHE_INFO, NICHE_LEVELS } from '@/lib/niche';
import { nicheSummary } from '@/lib/niches';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures, usePalette } from '@/theme';

/** Flags added this recently are tagged NEW. */
const NEW_FOR_MS = 2 * 24 * 60 * 60 * 1000;
const COLUMNS = 3;
const GAP = 10;

/** The Shelf: the flags you've collected, and how deep your collection goes. */
export default function ShelfScreen() {
  const palette = usePalette();
  const dark = useColorScheme() === 'dark';
  const { width } = useWindowDimensions();
  const now = useNow();
  const shelf = useAppStore((s) => s.favourites);
  const niches = useAppStore((s) => s.niches) ?? [];
  const collected = shelfFlags(shelf);
  const assets = new Set(collected.map(({ flag }) => flag.a));
  const summary = shelfSummary(assets, flagDirectory);
  const { depth, level, next, toNext } = shelfDepth(assets, flagDirectory);
  const tileWidth = (Math.min(width, 700) - 32 - GAP * (COLUMNS - 1)) / COLUMNS;
  // Empty slots finish the last row, or add a row when it's full: room for the next find.
  const placeholders = COLUMNS - (collected.length % COLUMNS);
  const browse = () => router.navigate('/learn');

  const share = () =>
    void Share.share({
      message: `My Niche Standard shelf: ${collected.length} flags, depth ${depth} (${NICHE_INFO[level].title}). How deep can you go?`,
    }).catch(() => {});

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share your shelf" hitSlop={10} style={[styles.round, { backgroundColor: palette.card }]}>
                <Icon name="share" size={18} color={palette.text} />
              </Pressable>
              <ProfileButton />
            </View>
          ),
        }}
      />

      <View style={[styles.depthCard, { backgroundColor: Tinctures.sable, borderWidth: dark ? StyleSheet.hairlineWidth : 0, borderColor: palette.separator }]}>
        <View style={styles.depthTop}>
          <Mono style={{ color: '#A0A3AA' }}>YOUR DEPTH</Mono>
          {collected.length > 0 && <DepthTag label={NICHE_INFO[level].title} background={Tinctures.gules} color="#FFFFFF" />}
        </View>
        <View style={styles.depthMiddle}>
          <Text style={styles.depthNumber} accessibilityLabel={`Your depth: ${depth}`}>{depth}</Text>
          <View style={{ alignItems: 'flex-end', flex: 1 }}>
            <Mono style={{ color: '#A0A3AA' }}>YOUR NICHES</Mono>
            <Text style={styles.niches} numberOfLines={2}>{nicheSummary(niches)}</Text>
          </View>
        </View>
        <DepthBar level={collected.length > 0 ? level : 0} color={Tinctures.argent} />
        <Text style={styles.depthNote}>
          {collected.length === 0
            ? 'Add flags to your shelf to find your depth.'
            : next
              ? `${toNext} more to reach ${NICHE_INFO[next].title}: collect deeper flags.`
              : 'As deep as it goes.'}
        </Text>
      </View>

      <View style={styles.collectedHeader}>
        <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">Collected</Text>
        <Mono>{`${formatCount(collected.length)} FLAG${collected.length === 1 ? '' : 'S'}`}</Mono>
      </View>
      <View style={styles.grid}>
        {collected.map(({ flag, record }) => {
          const isNew = now.getTime() - record.createdAt < NEW_FOR_MS;
          return (
            <Pressable
              key={flag.a}
              onPress={() => router.push({ pathname: '/region', params: { packId: record.packID, regionId: record.regionID } })}
              accessibilityRole="button"
              accessibilityLabel={`${flag.n}${isNew ? ', new' : ''}`}
              style={({ pressed }) => [{ width: tileWidth, opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.tile, { height: tileWidth * 0.8, backgroundColor: palette.card }]}>
                <FlagImage flag={{ asset: flag.a }} width={tileWidth - 24} height={tileWidth * 0.8 - 24} cornerRadius={2} />
                {isNew && <DepthTag label="New" background={Tinctures.gules} color="#FFFFFF" size="small" style={styles.newTag} />}
              </View>
              <Text style={[styles.tileName, { color: palette.text }]} numberOfLines={1}>{flag.n}</Text>
            </Pressable>
          );
        })}
        {Array.from({ length: placeholders }, (_, i) => (
          <Pressable
            key={`empty-${i}`}
            onPress={browse}
            accessibilityRole="button"
            accessibilityLabel="Find flags to add"
            style={({ pressed }) => [styles.tile, styles.empty, { width: tileWidth, height: tileWidth * 0.8, borderColor: palette.tertiaryText, opacity: pressed ? 0.6 : 1 }]}>
            <Icon name="plus" size={20} color={palette.secondaryText} />
          </Pressable>
        ))}
      </View>
      {collected.length === 0 && (
        <Button title="Find flags to collect" icon="learn" kind="bordered" onPress={browse} style={{ marginBottom: 20 }} />
      )}

      <Section header="By depth" footer="Tap Add to shelf on any flag's page to collect it.">
        {NICHE_LEVELS.map((lvl, i) => {
          const { caught, total } = summary.byLevel[lvl];
          return (
            <View key={lvl}>
              {i > 0 && <Separator />}
              <View style={styles.levelRow} accessible accessibilityLabel={`${NICHE_INFO[lvl].title}: ${caught} of ${total} collected`}>
                <View style={{ width: 96 }}>
                  <NicheBadge level={lvl} compact />
                </View>
                <ProgressBar value={total ? caught / total : 0} color={NICHE_INFO[lvl].color} style={{ flex: 1 }} />
                <Mono style={styles.fraction}>{caught} / {formatCount(total)}</Mono>
              </View>
            </View>
          );
        })}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  depthCard: { borderRadius: 22, padding: 18, gap: 12, marginBottom: 20 },
  depthTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  depthMiddle: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  depthNumber: { fontFamily: Fonts.display, fontSize: 64, lineHeight: 68, color: '#FFFFFF', letterSpacing: -2 },
  niches: { fontFamily: Fonts.semibold, fontSize: 14, color: '#FFFFFF', textAlign: 'right' },
  depthNote: { fontFamily: Fonts.body, fontSize: 13, color: '#F2A493' },
  collectedHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  heading: { fontFamily: Fonts.displayBold, fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginBottom: 24 },
  tile: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  newTag: { position: 'absolute', top: 6, left: 6 },
  tileName: { fontFamily: Fonts.semibold, fontSize: 12, marginTop: 6, marginLeft: 2 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed' },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  fraction: { minWidth: 56, textAlign: 'right' },
});
