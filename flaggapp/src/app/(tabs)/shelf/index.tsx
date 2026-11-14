import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, useWindowDimensions, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { ProfileButton } from '@/components/ProfileButton';
import { Chip, DepthBar, DepthTag, Mono } from '@/components/Specimen';
import { TabTitle } from '@/components/TabTitle';
import { Button, ProgressBar, Screen, Section, Separator } from '@/components/ui';
import { flagDirectory, shelfFlags } from '@/data/directory';
import { fold } from '@/lib/answerMatcher';
import { levelOf, shelfDepth, shelfSummary } from '@/lib/directory';
import { formatCount, NICHE_INFO, NICHE_LEVELS, type NicheLevel } from '@/lib/niche';
import { nicheSummary } from '@/lib/niches';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures, usePalette } from '@/theme';

/** Flags added this recently are tagged NEW. */
const NEW_FOR_MS = 2 * 24 * 60 * 60 * 1000;
const COLUMNS = 3;
const GAP = 10;
/** Favourites fanned out before "Unfold", and how each one leans. */
const FAN = 6;
const FAN_ANGLES = [-4, 3, -2, 4, -3, 2];

/** "Sonsorol, Gudja, Chuuk and 20 more" */
function favouritesSummary(names: string[]): string {
  if (names.length <= 3) return names.join(', ');
  return `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`;
}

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
  const tileWidth = (Math.min(width, 700) - 32 - 32 - GAP * (COLUMNS - 1)) / COLUMNS;
  // Six framed flags, overlapping by 42%, that must fit inside the card: the page and card
  // padding (64), the frames (6 each), room for the tilt and the "+N" badge.
  const fanRoom = Math.min(width, 700) - 64 - 12 - 30;
  const fanWidth = Math.min(92, Math.floor((fanRoom - FAN * 6) / (FAN - (FAN - 1) * 0.42)));
  const fanOverlap = fanWidth * 0.42;
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<NicheLevel | null>(null);
  const [query, setQuery] = useState('');
  const needle = fold(query.trim());
  const filtered = collected.filter(({ flag }) => (filter == null || levelOf(flag) === filter) && (!needle || fold(flag.n).includes(needle)));
  const filtering = filter != null || needle !== '';
  const toggle = () => {
    setExpanded(!expanded);
    setFilter(null);
    setQuery('');
  };
  const browse = () => router.navigate('/learn');
  const share = () => router.push('/share-shelf');

  return (
    <Screen>
      <TabTitle
        title="Shelf"
        right={
          <>
            <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share your shelf" hitSlop={10} style={[styles.round, { backgroundColor: palette.card }]}>
              <Icon name="share" size={18} color={palette.text} />
            </Pressable>
            <ProfileButton />
          </>
        }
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
        <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">Favourites</Text>
        <Mono>{`${formatCount(collected.length)} FLAG${collected.length === 1 ? '' : 'S'}`}</Mono>
      </View>
      <View style={[styles.favourites, { backgroundColor: palette.card }]}>
        {collected.length === 0 ? (
          <View style={{ gap: 12 }}>
            <Text style={{ fontFamily: Fonts.body, color: palette.secondaryText }}>
              No favourites yet. Tap Add to shelf on any flag to keep it here.
            </Text>
            <Button title="Find flags to collect" icon="learn" kind="bordered" onPress={browse} />
          </View>
        ) : !expanded ? (
          <>
            <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={`Unfold all ${collected.length} favourites`}>
              <View style={styles.fan}>
                {collected.slice(0, FAN).map(({ flag }, i) => (
                  <View
                    key={flag.a}
                    style={[styles.fanFlag, { marginLeft: i === 0 ? 0 : -fanOverlap, zIndex: FAN - i, transform: [{ rotate: `${FAN_ANGLES[i]}deg` }] }]}>
                    <FlagImage flag={{ asset: flag.a }} width={fanWidth} height={fanWidth * 0.66} cornerRadius={0} />
                  </View>
                ))}
                {collected.length > FAN && (
                  <View style={[styles.more, { backgroundColor: palette.ink }]}>
                    <Text style={{ fontFamily: Fonts.monoBold, fontSize: 13, color: palette.onInk }}>+{collected.length - FAN}</Text>
                  </View>
                )}
              </View>
            </Pressable>
            <View style={styles.fanFooter}>
              <Text style={{ flex: 1, fontFamily: Fonts.body, fontSize: 13, color: palette.secondaryText }} numberOfLines={2}>
                {favouritesSummary(collected.map(({ flag }) => flag.n))}
              </Text>
              {collected.length > 0 && (
                <Pressable
                  onPress={toggle}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.foldButton, { borderColor: palette.text, opacity: pressed ? 0.6 : 1 }]}>
                  <Text style={{ fontFamily: Fonts.semibold, fontSize: 15, color: palette.text }}>Unfold</Text>
                  <Icon name="chevronDown" size={13} color={palette.text} />
                </Pressable>
              )}
            </View>
          </>
        ) : (
          <>
            <View style={{ gap: 10, marginBottom: 14 }}>
              <View style={[styles.search, { backgroundColor: palette.background }]}>
                <Icon name="magnifier" size={16} color={palette.secondaryText} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search your favourites"
                  placeholderTextColor={palette.secondaryText}
                  style={[styles.searchInput, { color: palette.text }]}
                  clearButtonMode="while-editing"
                  autoCorrect={false}
                  accessibilityLabel="Search your favourites"
                />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
                <Chip label="All" selected={filter == null} onPress={() => setFilter(null)} />
                {NICHE_LEVELS.map((lvl) => (
                  <Chip key={lvl} label={`${NICHE_INFO[lvl].title} · ${summary.byLevel[lvl].caught}`} selected={filter === lvl} onPress={() => setFilter(lvl)} />
                ))}
              </ScrollView>
            </View>
            <View style={styles.grid}>
              {filtered.map(({ flag, record }) => {
                const isNew = now.getTime() - record.createdAt < NEW_FOR_MS;
                return (
                  <Pressable
                    key={flag.a}
                    onPress={() => router.push({ pathname: '/region', params: { packId: record.packID, regionId: record.regionID } })}
                    accessibilityRole="button"
                    accessibilityLabel={`${flag.n}${isNew ? ', new' : ''}`}
                    style={({ pressed }) => [{ width: tileWidth, opacity: pressed ? 0.7 : 1 }]}>
                    <View style={[styles.tile, { height: tileWidth * 0.72 }]}>
                      <View style={styles.tileFrame}>
                        <FlagImage flag={{ asset: flag.a }} width={tileWidth - 10} height={tileWidth * 0.72 - 10} cornerRadius={0} />
                      </View>
                      {isNew && <DepthTag label="New" background={Tinctures.gules} color="#FFFFFF" size="small" style={styles.newTag} />}
                    </View>
                    <Text style={[styles.tileName, { color: palette.text }]} numberOfLines={1}>{flag.n}</Text>
                  </Pressable>
                );
              })}
              {!filtering && (
                <Pressable
                  onPress={browse}
                  accessibilityRole="button"
                  accessibilityLabel="Find flags to add"
                  style={({ pressed }) => [{ width: tileWidth, opacity: pressed ? 0.6 : 1 }]}>
                  <View style={[styles.tile, styles.empty, { height: tileWidth * 0.72, borderColor: palette.tertiaryText }]}>
                    <Icon name="plus" size={22} color={palette.secondaryText} />
                  </View>
                  <Text style={[styles.tileName, { color: palette.secondaryText }]}>Add</Text>
                </Pressable>
              )}
            </View>
            {filtering && filtered.length === 0 && (
              <Text style={{ fontFamily: Fonts.body, color: palette.secondaryText, marginBottom: 12 }}>No favourites match.</Text>
            )}
            <Pressable
              onPress={toggle}
              accessibilityRole="button"
              style={({ pressed }) => [styles.foldWide, { borderColor: palette.text, opacity: pressed ? 0.6 : 1 }]}>
              <Text style={{ fontFamily: Fonts.semibold, fontSize: 15, color: palette.text }}>Fold away</Text>
              <Icon name="chevronUp" size={13} color={palette.text} />
            </Pressable>
          </>
        )}
      </View>

      <Section header="By depth" footer="Tap Add to shelf on any flag's page to add it to your favourites.">
        {NICHE_LEVELS.map((lvl, i) => {
          const { caught, total } = summary.byLevel[lvl];
          return (
            <View key={lvl}>
              {i > 0 && <Separator />}
              <View style={styles.levelRow} accessible accessibilityLabel={`${NICHE_INFO[lvl].title}: ${caught} of ${total} collected`}>
                <View style={{ width: 96 }}>
                  <DepthTag label={NICHE_INFO[lvl].title} level={lvl} size="small" />
                </View>
                <ProgressBar value={total ? caught / total : 0} color={Tinctures.gules} style={{ flex: 1 }} />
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginBottom: 14 },
  favourites: { borderRadius: 22, padding: 16, marginBottom: 24 },
  fan: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingLeft: 4, overflow: 'hidden' },
  fanFlag: {
    backgroundColor: '#FFFFFF', padding: 3, borderRadius: 3,
    shadowColor: '#000000', shadowOpacity: 0.22, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  more: { marginLeft: -22, zIndex: 10, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-end' },
  fanFooter: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  foldButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  foldWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderRadius: 999, paddingVertical: 12 },
  tileFrame: {
    backgroundColor: '#FFFFFF', padding: 3, borderRadius: 4,
    shadowColor: '#000000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  tile: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  newTag: { position: 'absolute', top: 6, left: 6 },
  tileName: { fontFamily: Fonts.semibold, fontSize: 12, marginTop: 6, marginLeft: 2 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed' },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  fraction: { minWidth: 56, textAlign: 'right' },
});
