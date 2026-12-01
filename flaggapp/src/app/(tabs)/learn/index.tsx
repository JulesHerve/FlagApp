import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { FramedFlag } from '@/components/ColourField';
import { TabSwipe } from '@/components/TabSwipe';
import { FlagCard } from '@/components/FlagCard';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { PackRow } from '@/components/PackRow';
import { ProfileButton } from '@/components/ProfileButton';
import { Mono } from '@/components/Specimen';
import { TabTitle } from '@/components/TabTitle';
import { Caption, Section, Separator } from '@/components/ui';
import { catalog, catalogEntries, catalogEntry, entryLevel, packSizes } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import type { CatalogEntry } from '@/data/types';
import { fold } from '@/lib/answerMatcher';
import { matchesSearch } from '@/lib/browse';
import { nativeChrome } from '@/lib/nativeChrome';
import type { DirectoryFlag } from '@/lib/directory';
import { nichePacks } from '@/lib/niches';
import { usePackProgress } from '@/state/hooks';
import { Fonts, Tinctures, usePalette } from '@/theme';

/** Learn by kind of flag. Each one shows the packs of one or more niches (src/lib/niches.ts). */
const CATEGORIES = [
  { id: 'countries', title: 'Countries', niches: ['countries'] },
  { id: 'subdivisions', title: 'States, counties & towns', niches: ['states', 'counties', 'towns'] },
  { id: 'islands', title: 'Islands', niches: ['islands'] },
  { id: 'lost', title: 'Historical', niches: ['lost'] },
  { id: 'peoples', title: 'Peoples & disputed lands', niches: ['peoples'] },
  { id: 'organisations', title: 'Organisations & militaries', niches: ['organisations', 'signals'] },
  { id: 'heads', title: 'Heads of state', niches: ['royals'] },
  { id: 'bonus', title: 'Bonus', niches: ['micronations', 'pirates'] },
] as const;

type CategoryID = (typeof CATEGORIES)[number]['id'];

const packsByCategory = nichePacks(catalog);

/** Each category's packs, easiest first. */
const categoryPacks: Record<CategoryID, CatalogEntry[]> = Object.fromEntries(
  CATEGORIES.map((item) => [
    item.id,
    [...new Set(item.niches.flatMap((niche) => packsByCategory[niche] ?? []))]
      .map((id) => catalogEntry(id))
      .filter((entry): entry is CatalogEntry => entry != null)
      .sort((a, b) => entryLevel(a) - entryLevel(b) || (a.niche ?? 0) - (b.niche ?? 0)),
  ]),
) as Record<CategoryID, CatalogEntry[]>;

/** Three flags to show beside each category: the best-known ones, from different packs where it can. */
const categoryFlags: Record<CategoryID, DirectoryFlag[]> = Object.fromEntries(
  CATEGORIES.map((item) => {
    const ids = new Set(categoryPacks[item.id].map((entry) => entry.id));
    const flags = flagDirectory.flags.filter((flag) => ids.has(flag.p)).sort((a, b) => a.s - b.s);
    const picked: DirectoryFlag[] = [];
    const usedPacks = new Set<string>();
    for (const flag of flags) {
      if (picked.length === 3) break;
      if (!usedPacks.has(flag.p)) {
        picked.push(flag);
        usedPacks.add(flag.p);
      }
    }
    for (const flag of flags) {
      if (picked.length === 3) break;
      if (!picked.includes(flag)) picked.push(flag);
    }
    return [item.id, picked];
  }),
) as Record<CategoryID, DirectoryFlag[]>;

/** Everything searchable about a flag: its name and its pack's title. */
const searchText = new Map(flagDirectory.flags.map((flag) => [flag.a, fold(`${flag.n} ${catalogEntry(flag.p)?.title ?? ''}`)]));
const FLAG_RESULTS = 20;

/** Learn: carry on where you left off, browse every kind of flag, or search. */
export default function LearnScreen() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [category, setCategory] = useState<CategoryID | null>(null);
  const progress = usePackProgress();
  const cardWidth = (Math.min(width, 700) - 32 - 10) / 2;

  const needle = fold(query.trim());
  const flagResults = needle ? flagDirectory.flags.filter((flag) => searchText.get(flag.a)?.includes(needle)).slice(0, FLAG_RESULTS) : [];
  const packResults = needle ? catalogEntries.filter((entry) => matchesSearch(entry, query)) : [];
  // The pack to continue: the one you're furthest into, or the world's countries to start.
  const continuing = catalogEntries
    .filter((entry) => entry.available && (progress[entry.id] ?? 0) > 0 && (progress[entry.id] ?? 0) < 1)
    .sort((a, b) => (progress[b.id] ?? 0) - (progress[a.id] ?? 0))[0] ?? catalogEntry('world-countries');
  const learned = (item: CategoryID) => {
    let known = 0;
    let total = 0;
    for (const entry of categoryPacks[item]) {
      const size = packSizes[entry.id] ?? 0;
      known += (progress[entry.id] ?? 0) * size;
      total += size;
    }
    return total > 0 ? known / total : 0;
  };
  const chosen = category ? CATEGORIES.find((item) => item.id === category) : undefined;

  return (
    <TabSwipe index={1}>
      <ScrollView
        style={{ flex: 1, backgroundColor: palette.background }}
        contentContainerStyle={styles.page}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled">
        {nativeChrome ? (
          <>
            {/* iOS: the system search bar (pull down to reveal it) and the You button, in the navigation bar. */}
            <Stack.SearchBar
              placeholder="Search a flag, place or pack"
              autoCapitalize="none"
              onChangeText={(event) => setQuery(event.nativeEvent.text)}
              onCancelButtonPress={() => setQuery('')}
            />
            <Stack.Toolbar placement="right">
              <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel="Account & settings" onPress={() => router.push('/you/account')} />
            </Stack.Toolbar>
          </>
        ) : (
          <TabTitle
            title="Learn"
            right={
              <>
                <Pressable
                  onPress={() => {
                    setSearching(!searching);
                    setQuery('');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={searching ? 'Close search' : 'Search a flag, place or pack'}
                  hitSlop={6}
                  style={({ pressed }) => [styles.round, { backgroundColor: searching ? palette.tintFill : palette.card, borderColor: searching ? palette.tintFill : palette.separator, opacity: pressed ? 0.6 : 1 }]}>
                  <Icon name={searching ? 'xmark' : 'magnifier'} size={18} color={searching ? palette.onTint : palette.text} />
                </Pressable>
                <ProfileButton />
              </>
            }
          />
        )}

        {!nativeChrome && searching && (
          <View style={[styles.search, { backgroundColor: palette.card, borderColor: palette.separator }]}>
            <Icon name="magnifier" size={16} color={palette.secondaryText} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search a flag, place or pack"
              placeholderTextColor={palette.secondaryText}
              style={[styles.searchInput, { color: palette.text }]}
              clearButtonMode="while-editing"
              autoFocus
              autoCorrect={false}
              spellCheck={false}
              accessibilityLabel="Search a flag, place or pack"
            />
          </View>
        )}

        {needle ? (
          <>
            {packResults.length > 0 && (
              <Section header="Packs">
                {packResults.map((entry, i) => (
                  <View key={entry.id}>
                    {i > 0 && <Separator />}
                    <PackRow entry={entry} progress={progress[entry.id]} />
                  </View>
                ))}
              </Section>
            )}
            <Text style={[styles.heading, { color: palette.text }]}>Flags</Text>
            {flagResults.length === 0 ? (
              <Caption>No flags match “{query.trim()}”.</Caption>
            ) : (
              <View style={styles.grid}>
                {flagResults.map((flag) => (
                  <FlagCard key={flag.a} flag={flag} width={cardWidth} onPress={() => router.push({ pathname: '/region', params: { packId: flag.p, regionId: flag.r } })} />
                ))}
              </View>
            )}
          </>
        ) : chosen ? (
          <>
            <Pressable onPress={() => setCategory(null)} accessibilityRole="button" accessibilityLabel="Back to all kinds of flag" hitSlop={8} style={styles.back}>
              <Icon name="back" size={15} color={palette.text} />
              <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: palette.text }}>Browse</Text>
            </Pressable>
            <View style={{ gap: 2 }}>
              <Text style={[styles.categoryTitle, { color: palette.text }]} accessibilityRole="header">{chosen.title}</Text>
              <Mono style={{ fontSize: 13 }}>
                {`${categoryPacks[chosen.id].length} pack${categoryPacks[chosen.id].length === 1 ? '' : 's'} · ${Math.round(learned(chosen.id) * 100)}% learned`}
              </Mono>
            </View>
            <Section>
              {categoryPacks[chosen.id].map((entry, i) => (
                <View key={entry.id}>
                  {i > 0 && <Separator />}
                  <PackRow entry={entry} progress={progress[entry.id]} />
                </View>
              ))}
            </Section>
          </>
        ) : (
          <>
            {continuing && <ContinueCard entry={continuing} progress={progress[continuing.id] ?? 0} />}

            <View>
              <Mono style={{ fontSize: 13, marginBottom: 6 }}>Browse</Mono>
              {CATEGORIES.map((item) => {
                const share = learned(item.id);
                return (
                  <View key={item.id}>
                    {/* The divider doubles as the category's progress: Sable for the part you've learned. */}
                    <View style={[styles.divider, { backgroundColor: palette.separator }]}>
                      <View style={{ width: `${Math.round(share * 100)}%`, height: 2, backgroundColor: palette.ink }} />
                    </View>
                    <Pressable
                      onPress={() => setCategory(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.title}, ${categoryPacks[item.id].length} packs, ${Math.round(share * 100)} percent learned`}
                      style={({ pressed }) => [styles.categoryRow, { opacity: pressed ? 0.6 : 1 }]}>
                      <FlagStack flags={categoryFlags[item.id]} />
                      <Text style={[styles.categoryName, { color: palette.text }]} numberOfLines={2}>{item.title}</Text>
                      <Text style={[styles.count, { color: palette.secondaryText }]}>{categoryPacks[item.id].length}</Text>
                      <Icon name="chevronRight" size={13} color={palette.tertiaryText} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </TabSwipe>
  );
}

/** Three small framed flags, overlapping a little. */
function FlagStack({ flags }: { flags: DirectoryFlag[] }) {
  return (
    <View style={styles.stack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {flags.map((flag, i) => (
        <View key={flag.a} style={[styles.stackFlag, { marginLeft: i === 0 ? 0 : -4, zIndex: 3 - i }]}>
          <FlagImage flag={{ asset: flag.a }} width={20} height={14} cornerRadius={0} />
        </View>
      ))}
    </View>
  );
}

/** The dark "Continue" card: the pack you're furthest into, with a play button. */
function ContinueCard({ entry, progress }: { entry: CatalogEntry; progress: number }) {
  const flag = entry.countryFlag ?? flagDirectory.flags.find((f) => f.p === entry.id)?.a;
  const open = () => router.push({ pathname: '/learn/pack/[id]', params: { id: entry.id } });
  const play = () => router.push({ pathname: '/quiz-setup', params: { packId: entry.id, mode: 'flagToName' } });
  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`Continue ${entry.title}, ${Math.round(progress * 100)} percent learned`}
      style={({ pressed }) => [styles.continue, { opacity: pressed ? 0.9 : 1 }]}>
      <View style={styles.continueFlag}>
        {flag ? <FramedFlag flag={{ asset: flag }} maxWidth={52} maxHeight={36} /> : null}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: Tinctures.or }}>Continue</Text>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: '#FFFFFF', letterSpacing: -0.3 }} numberOfLines={1}>{entry.title}</Text>
        <View style={styles.continueTrack}>
          <View style={{ width: `${Math.max(2, Math.round(progress * 100))}%`, height: '100%', backgroundColor: Tinctures.or, borderRadius: 2 }} />
        </View>
      </View>
      <Pressable onPress={play} accessibilityRole="button" accessibilityLabel={`Play ${entry.title}`} hitSlop={8}
        style={({ pressed }) => [styles.play, { opacity: pressed ? 0.8 : 1 }]}>
        <Icon name="play" size={18} color={Tinctures.sable} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32, gap: 14 },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  heading: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  continue: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, backgroundColor: Tinctures.sable },
  continueFlag: { width: 58, alignItems: 'center' },
  continueTrack: { height: 4, borderRadius: 2, backgroundColor: '#3A3835', overflow: 'hidden', marginTop: 4, marginRight: 8 },
  play: { width: 44, height: 44, borderRadius: 22, backgroundColor: Tinctures.or, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 2, borderRadius: 1, overflow: 'hidden' },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, minHeight: 58 },
  categoryName: { flex: 1, fontFamily: Fonts.bold, fontSize: 18, letterSpacing: -0.3 },
  count: { fontFamily: Fonts.semibold, fontSize: 13, fontVariant: ['tabular-nums'] },
  stack: { flexDirection: 'row', width: 64 },
  stackFlag: {
    backgroundColor: '#FFFFFF', padding: 1.5,
    shadowColor: '#000000', shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  categoryTitle: { fontFamily: Fonts.bold, fontSize: 28, letterSpacing: -0.8 },
});
