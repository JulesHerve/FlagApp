import { router, Stack } from 'expo-router';
import { Pressable, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { NicheBadge } from '@/components/NicheViews';
import { DepthBar, DepthTag, Mono } from '@/components/Specimen';
import { ProgressBar, Row, Screen, Section, Separator } from '@/components/ui';
import { catalog } from '@/data/catalog';
import { directoryFlag, flagDirectory } from '@/data/locker';
import { lockerSummary, shelfDepth, type Catch } from '@/lib/locker';
import { formatCount, NICHE_INFO, NICHE_LEVELS } from '@/lib/niche';
import { nicheSummary } from '@/lib/niches';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures, usePalette } from '@/theme';

/** Catches this recent are tagged NEW. */
const NEW_FOR_MS = 2 * 24 * 60 * 60 * 1000;
const COLUMNS = 3;
const GAP = 10;

/** The Shelf: every flag you've spotted in the wild, your depth, and the Flagdex. */
export default function ShelfScreen() {
  const palette = usePalette();
  const dark = useColorScheme() === 'dark';
  const { width } = useWindowDimensions();
  const now = useNow();
  const catches = useAppStore((s) => s.catches);
  const niches = useAppStore((s) => s.niches) ?? [];
  const all = Object.values(catches).sort((a, b) => b.caughtAt - a.caughtAt);
  const summary = lockerSummary(all, flagDirectory);
  const { depth, level, next, toNext } = shelfDepth(summary.caught, flagDirectory);
  const tileWidth = (Math.min(width, 700) - 32 - GAP * (COLUMNS - 1)) / COLUMNS;

  // The latest catch of each flag, newest first.
  const latest = new Map<string, Catch>();
  for (const item of all) if (!latest.has(item.asset)) latest.set(item.asset, item);
  const collected = [...latest.values()];
  // Empty slots finish the last row, or add a row when it's full: room for the next find.
  const placeholders = COLUMNS - (collected.length % COLUMNS);
  const spot = () => router.navigate('/spot');

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={spot} accessibilityRole="button" accessibilityLabel="Spot a flag" hitSlop={10}>
              <Icon name="viewfinder" size={22} color={palette.text} />
            </Pressable>
          ),
        }}
      />

      <View style={[styles.depthCard, { backgroundColor: Tinctures.sable, borderWidth: dark ? StyleSheet.hairlineWidth : 0, borderColor: palette.separator }]}>
        <View style={styles.depthTop}>
          <Mono style={{ color: '#A0A3AA' }}>YOUR DEPTH</Mono>
          {all.length > 0 && <DepthTag label={NICHE_INFO[level].title} background={Tinctures.gules} color="#FFFFFF" />}
        </View>
        <View style={styles.depthMiddle}>
          <Text style={styles.depthNumber} accessibilityLabel={`Your depth: ${depth}`}>{depth}</Text>
          <View style={{ alignItems: 'flex-end', flex: 1 }}>
            <Mono style={{ color: '#A0A3AA' }}>YOUR NICHES</Mono>
            <Text style={styles.niches} numberOfLines={2}>{nicheSummary(niches)}</Text>
          </View>
        </View>
        <DepthBar level={all.length > 0 ? level : 0} color={Tinctures.argent} />
        <Text style={styles.depthNote}>
          {all.length === 0
            ? 'Spot a flag in the wild to start your shelf.'
            : next
              ? `${toNext} more to reach ${NICHE_INFO[next].title}: spot deeper flags.`
              : 'As deep as it goes.'}
        </Text>
      </View>

      <View style={styles.collectedHeader}>
        <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">Collected</Text>
        <Mono>{`${formatCount(collected.length)} FLAG${collected.length === 1 ? '' : 'S'}`}</Mono>
      </View>
      <View style={styles.grid}>
        {collected.map((item) => {
          const flag = directoryFlag(item.asset);
          if (!flag) return null;
          const isNew = now.getTime() - item.caughtAt < NEW_FOR_MS;
          return (
            <Pressable
              key={item.asset}
              onPress={() => router.push({ pathname: '/shelf/catch/[id]', params: { id: item.id } })}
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
            onPress={spot}
            accessibilityRole="button"
            accessibilityLabel="Spot a flag"
            style={({ pressed }) => [styles.tile, styles.empty, { width: tileWidth, height: tileWidth * 0.8, borderColor: palette.tertiaryText, opacity: pressed ? 0.6 : 1 }]}>
            <Icon name="plus" size={20} color={palette.secondaryText} />
          </Pressable>
        ))}
      </View>

      <Section header="By depth" footer="The deeper the flag, the rarer the find.">
        {NICHE_LEVELS.map((lvl, i) => {
          const { caught, total } = summary.byLevel[lvl];
          return (
            <View key={lvl}>
              {i > 0 && <Separator />}
              <View style={styles.levelRow} accessible accessibilityLabel={`${NICHE_INFO[lvl].title}: ${caught} of ${total} spotted`}>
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

      {catalog.sections.map((section) => {
        const packs = section.packs.filter((entry) => summary.packs[entry.id]);
        if (packs.length === 0) return null;
        return (
          <Section key={section.id} header={`Flagdex · ${section.title}`}>
            {packs.map((entry, i) => {
              const { caught, total } = summary.packs[entry.id];
              const complete = caught === total;
              return (
                <View key={entry.id}>
                  {i > 0 && <Separator />}
                  <Row
                    onPress={() => router.push({ pathname: '/shelf/dex/[id]', params: { id: entry.id } })}
                    accessibilityLabel={`${entry.title}, ${caught} of ${total} spotted`}
                    chevron>
                    <View style={styles.packRow}>
                      {entry.countryFlag ? (
                        <FlagImage flag={{ asset: entry.countryFlag }} width={36} height={24} cornerRadius={3} />
                      ) : (
                        <View style={{ width: 36, alignItems: 'center' }}>
                          <Icon name="globe" size={22} color={palette.secondaryText} />
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 6 }}>
                        <Text style={{ color: palette.text, fontFamily: Fonts.medium, fontSize: 15 }} numberOfLines={1}>{entry.title}</Text>
                        <ProgressBar value={caught / total} color={complete ? palette.success : palette.ink} />
                      </View>
                      {complete ? (
                        <Icon name="checkmarkCircle" size={18} color={palette.success} />
                      ) : (
                        <Mono style={styles.fraction}>{caught} / {total}</Mono>
                      )}
                    </View>
                  </Row>
                </View>
              );
            })}
          </Section>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  packRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
