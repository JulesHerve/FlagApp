import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { FlagFan, FoldAwayButton } from '@/components/FlagFan';
import { TabSwipe } from '@/components/TabSwipe';
import { CountUp } from '@/components/QuizParts';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { ProfileButton } from '@/components/ProfileButton';
import { Chip, DepthBar, DepthTag, LEVEL_TAGS, Mono } from '@/components/Specimen';
import { TabTitle } from '@/components/TabTitle';
import { Button, ProgressBar, Screen, Section, Separator } from '@/components/ui';
import { flagDirectory, flagTone, knownFlags, shelfFlags } from '@/data/directory';
import { FramedFlag } from '@/components/ColourField';
import { LevelTag } from '@/components/Specimen';
import { fold } from '@/lib/answerMatcher';
import { nativeChrome } from '@/lib/nativeChrome';
import { levelOf, shelfDepth, shelfSummary } from '@/lib/directory';
import { formatCount, NICHE_INFO, NICHE_LEVELS, NicheLevel } from '@/lib/niche';
import { nicheSummary } from '@/lib/niches';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures, usePalette, useScheme } from '@/theme';

/** Flags added this recently are tagged NEW. */
const NEW_FOR_MS = 2 * 24 * 60 * 60 * 1000;
const COLUMNS = 3;
const GAP = 10;

/** Favourites: the flags you've saved, and how deep they go. */
export default function ShelfScreen() {
  const palette = usePalette();
  const dark = useScheme() === 'dark';
  const { width } = useWindowDimensions();
  const now = useNow();
  const shelf = useAppStore((s) => s.favourites);
  const niches = useAppStore((s) => s.niches) ?? [];
  const collected = shelfFlags(shelf);
  const reviews = useAppStore((s) => s.reviews);
  const rarest = knownFlags(reviews).slice(0, 5);
  const assets = new Set(collected.map(({ flag }) => flag.a));
  const summary = shelfSummary(assets, flagDirectory);
  const { depth, level, next, toNext } = shelfDepth(assets, flagDirectory);
  // Rounded down (and a point spare) so three always fit: an exact fit can wrap to two on iOS.
  const tileWidth = Math.floor((Math.min(width, 700) - 32 - 32 - GAP * (COLUMNS - 1)) / COLUMNS) - 1;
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
    <TabSwipe index={3}>
      <Screen>
        {nativeChrome ? (
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Button icon="square.and.arrow.up" accessibilityLabel="Share your favourites" onPress={share} />
            <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel="Account & settings" onPress={() => router.push('/you/account')} />
          </Stack.Toolbar>
        ) : (
          <TabTitle
            title="Favourites"
            right={
              <>
                <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share your favourites" hitSlop={10} style={[styles.round, { backgroundColor: palette.card, borderColor: palette.separator }]}>
                  <Icon name="share" size={18} color={palette.text} />
                </Pressable>
                <ProfileButton />
              </>
            }
          />
        )}

        <View style={[styles.depthCard, { backgroundColor: Tinctures.or }]}>
          <View style={styles.depthTop}>
            <Mono style={{ color: Tinctures.sable, opacity: 0.6, fontSize: 13 }}>Your depth</Mono>
            {collected.length > 0 && (
              <DepthTag
                label={NICHE_INFO[level].title}
                // On the Or card, Known's yellow tag would vanish: it goes Sable instead.
                background={LEVEL_TAGS[level].background === Tinctures.or ? Tinctures.sable : LEVEL_TAGS[level].background}
                color={LEVEL_TAGS[level].background === Tinctures.or ? Tinctures.or : LEVEL_TAGS[level].text}
              />
            )}
          </View>
          <View style={styles.depthMiddle}>
            <CountUp value={depth} style={styles.depthNumber} accessibilityLabel={`Your depth: ${depth}`} />
            <View style={{ alignItems: 'flex-end', flex: 1 }}>
              <Mono style={{ color: Tinctures.sable, opacity: 0.6, fontSize: 13 }}>Your niches</Mono>
              <Text style={styles.niches} numberOfLines={2}>{nicheSummary(niches)}</Text>
            </View>
          </View>
          <DepthBar level={collected.length > 0 ? level : 0} color={Tinctures.sable} track="rgba(20,19,18,0.15)" thickness={5} />
          <Text style={styles.depthNote}>
            {collected.length === 0
              ? 'Add favourites to find your depth.'
              : next
                ? `${toNext} more to reach ${NICHE_INFO[next].title}: favourite deeper flags.`
                : 'As deep as it goes.'}
          </Text>
        </View>

        <View style={styles.collectedHeader}>
          <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">Favourites</Text>
          <Mono style={{ fontSize: 13 }}>{`${formatCount(collected.length)} flag${collected.length === 1 ? '' : 's'}`}</Mono>
        </View>
        <View style={[styles.favourites, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          {collected.length === 0 ? (
            <View style={{ gap: 12 }}>
              <Text style={{ fontFamily: Fonts.body, color: palette.secondaryText }}>
                No favourites yet. Tap Add to favourites on any flag to keep it here.
              </Text>
              <Button title="Find flags to favourite" icon="learn" onPress={browse} />
            </View>
          ) : !expanded ? (
            <FlagFan
              assets={collected.map(({ flag }) => flag.a)}
              names={collected.map(({ flag }) => flag.n)}
              noun="favourites"
              onUnfold={toggle}
            />
          ) : (
            <>
              <View style={{ gap: 10, marginBottom: 14 }}>
                <View style={[styles.search, { backgroundColor: palette.background, borderColor: palette.separator }]}>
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
                      {/* On the flag's own colour, as on its page. */}
                      <View style={[styles.tile, { height: tileWidth * 0.72, backgroundColor: flagTone(flag.a).background }]}>
                        <FramedFlag flag={{ asset: flag.a }} maxWidth={tileWidth - 22} maxHeight={tileWidth * 0.72 - 20} />
                        {isNew && <DepthTag label="New" background={palette.tintFill} color={palette.onTint} size="small" style={styles.newTag} />}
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
                    <View style={[styles.tile, styles.empty, { height: tileWidth * 0.72, borderColor: Tinctures.orDeep, backgroundColor: `${Tinctures.or}33` }]}>
                      <Icon name="plus" size={22} color={palette.text} />
                    </View>
                    <Text style={[styles.tileName, { color: palette.secondaryText }]}>Add</Text>
                  </Pressable>
                )}
              </View>
              {filtering && filtered.length === 0 && (
                <Text style={{ fontFamily: Fonts.body, color: palette.secondaryText, marginBottom: 12 }}>No favourites match.</Text>
              )}
              <FoldAwayButton onPress={toggle} />
            </>
          )}
        </View>

        {rarest.length > 0 && (
          <Section header="Rarest flags you know" footer="From your answers in quizzes and flashcards: the least-known flags you've got to Familiar or Mastered.">
            {rarest.map((flag, i) => (
              <View key={flag.a}>
                {i > 0 && <Separator />}
                <Pressable
                  onPress={() => router.push({ pathname: '/region', params: { packId: flag.p, regionId: flag.r } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${i + 1}. ${flag.n}`}
                  style={({ pressed }) => [styles.rareRow, { backgroundColor: pressed ? palette.fill : 'transparent' }]}>
                  <Text style={[styles.rareRank, { color: palette.secondaryText }]}>{i + 1}</Text>
                  <FlagImage flag={{ asset: flag.a }} width={52} height={36} cornerRadius={0} mat={2} />
                  <Text style={{ flex: 1, fontFamily: Fonts.semibold, fontSize: 15, color: palette.text }} numberOfLines={2}>{flag.n}</Text>
                  <LevelTag score={flag.s} size="small" />
                </Pressable>
              </View>
            ))}
          </Section>
        )}

        <Section header="By depth" footer="Tap Add to favourites on any flag's page to keep it here.">
          {NICHE_LEVELS.map((lvl, i) => {
            const { caught, total } = summary.byLevel[lvl];
            return (
              <View key={lvl}>
                {i > 0 && <Separator />}
                <View style={styles.levelRow} accessible accessibilityLabel={`${NICHE_INFO[lvl].title}: ${caught} of ${total} in favourites`}>
                  <View style={{ width: 96 }}>
                    <DepthTag label={NICHE_INFO[lvl].title} level={lvl} size="small" />
                  </View>
                  <ProgressBar value={total ? caught / total : 0} color={Tinctures.orDeep} height={6} style={{ flex: 1 }} />
                  <Text style={[styles.fraction, { color: palette.text }]}>{caught} / {formatCount(total)}</Text>
                </View>
              </View>
            );
          })}
        </Section>
      </Screen>
    </TabSwipe>
  );
}

const styles = StyleSheet.create({
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  depthCard: { borderRadius: 20, padding: 18, gap: 14, marginBottom: 20 },
  depthTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  depthMiddle: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  depthNumber: { fontFamily: Fonts.display, fontSize: 64, lineHeight: 68, color: Tinctures.sable, letterSpacing: -2 },
  niches: { fontFamily: Fonts.bold, fontSize: 16, color: Tinctures.sable, textAlign: 'right' },
  depthNote: { fontFamily: Fonts.medium, fontSize: 14, color: Tinctures.sable, opacity: 0.75 },
  collectedHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  heading: { fontFamily: Fonts.bold, fontSize: 24, letterSpacing: -0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginBottom: 14 },
  favourites: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 24 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  tile: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  newTag: { position: 'absolute', top: 6, left: 6 },
  tileName: { fontFamily: Fonts.semibold, fontSize: 12, marginTop: 6, marginLeft: 2 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed' },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  rareRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  rareRank: { fontFamily: Fonts.display, fontSize: 18, width: 18, textAlign: 'center' },
  fraction: { minWidth: 64, textAlign: 'right', fontFamily: Fonts.bold, fontSize: 14 },
});
