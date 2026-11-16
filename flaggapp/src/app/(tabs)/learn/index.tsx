import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { PackBrowser } from '@/components/PackBrowser';
import { PackRow } from '@/components/PackRow';
import { ProfileButton } from '@/components/ProfileButton';
import { Chip } from '@/components/Specimen';
import { TabTitle } from '@/components/TabTitle';
import { Caption, Section, Separator } from '@/components/ui';
import { catalog, catalogEntries, catalogEntry, entryLevel } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import { fold } from '@/lib/answerMatcher';
import { matchesSearch } from '@/lib/browse';
import { nichePacks } from '@/lib/niches';
import { usePackProgress } from '@/state/hooks';
import { Fonts, SWATCHES, usePalette } from '@/theme';

/** Learn by kind of flag. Each filter shows the packs of one or more niches (src/lib/niches.ts). */
const CATEGORIES = [
  { id: 'all', title: 'All', niches: [], icon: 'grid' },
  { id: 'countries', title: 'Countries', niches: ['countries'], icon: 'globeOutline' },
  { id: 'states', title: 'States & provinces', niches: ['states'], icon: 'map' },
  { id: 'counties', title: 'Counties & shires', niches: ['counties'], icon: 'columns' },
  { id: 'towns', title: 'Cities & towns', niches: ['towns'], icon: 'buildings' },
  { id: 'islands', title: 'Islands', niches: ['islands'], icon: 'waves' },
  { id: 'lost', title: 'Historical', niches: ['lost'], icon: 'hourglass' },
  { id: 'peoples', title: 'Peoples & disputed lands', niches: ['peoples'], icon: 'peopleOutline' },
  { id: 'organisations', title: 'Organisations & international', niches: ['organisations', 'signals'], icon: 'office' },
  { id: 'heads', title: 'Heads of state', niches: ['royals'], icon: 'crownOutline' },
  { id: 'bonus', title: 'Bonus', niches: ['micronations', 'pirates'], icon: 'sparkles' },
  { id: 'design', title: 'Flags by design', niches: ['design'], icon: 'palette' },
] as const;

type CategoryID = (typeof CATEGORIES)[number]['id'];

const packsByCategory = nichePacks(catalog);
/** Everything searchable about a flag: its name and its pack's title. */
const searchText = new Map(flagDirectory.flags.map((flag) => [flag.a, fold(`${flag.n} ${catalogEntry(flag.p)?.title ?? ''}`)]));
const FLAG_RESULTS = 20;

/** Learn: every pack, by kind of place, with flashcards and quizzes inside each. */
export default function LearnScreen() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryID>('all');
  const progress = usePackProgress();
  const cardWidth = (Math.min(width, 700) - 32 - 10) / 2;
  const tileWidth = (Math.min(width, 700) - 32 - 10) / 2;

  const needle = fold(query.trim());
  const flagResults = needle ? flagDirectory.flags.filter((flag) => searchText.get(flag.a)?.includes(needle)).slice(0, FLAG_RESULTS) : [];
  const packResults = needle ? catalogEntries.filter((entry) => matchesSearch(entry, query)) : [];
  const inProgress = catalogEntries
    .filter((entry) => entry.available && (progress[entry.id] ?? 0) > 0 && (progress[entry.id] ?? 0) < 1)
    .sort((a, b) => (progress[b.id] ?? 0) - (progress[a.id] ?? 0))
    .slice(0, 3);
  const categoryPacks = category === 'all'
    ? []
    : [...new Set(CATEGORIES.find((item) => item.id === category)!.niches.flatMap((niche) => packsByCategory[niche] ?? []))]
        .map((id) => catalogEntry(id))
        .filter((entry) => entry != null)
        .sort((a, b) => entryLevel(a) - entryLevel(b) || (a.niche ?? 0) - (b.niche ?? 0));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.page}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled">
      <TabTitle title="Learn" right={<ProfileButton />} />
      <View style={[styles.search, { backgroundColor: palette.card, borderColor: palette.separator }]}>
        <Icon name="magnifier" size={16} color={palette.secondaryText} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search a flag, place or pack"
          placeholderTextColor={palette.secondaryText}
          style={[styles.searchInput, { color: palette.text }]}
          clearButtonMode="while-editing"
          autoCorrect={false}
          accessibilityLabel="Search a flag, place or pack"
        />
      </View>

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
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
            {CATEGORIES.map((item) => (
              <Chip key={item.id} label={item.title} selected={item.id === category} onPress={() => setCategory(item.id)} />
            ))}
          </ScrollView>

          {category === 'all' && (
            <View style={styles.tiles}>
              {CATEGORIES.filter((item) => item.id !== 'all').map((item, i) => {
                const count = new Set(item.niches.flatMap((niche) => packsByCategory[niche] ?? [])).size;
                // Icon tiles cycle Or, Sable and Grey, two to a row so neighbours differ.
                const swatch = SWATCHES[[0, 1, 2, 0, 1, 2][i % 6]];
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setCategory(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title}, ${count} packs`}
                    style={({ pressed }) => [styles.tile, { width: tileWidth, backgroundColor: palette.card, borderColor: palette.separator, opacity: pressed ? 0.8 : 1 }]}>
                    <View style={[styles.tileIcon, { backgroundColor: swatch.background }]}>
                      <Icon name={item.icon} size={18} color={swatch.foreground} />
                    </View>
                    <View style={{ gap: 1, flex: 1 }}>
                      <Text style={[styles.tileTitle, { color: palette.text }]} numberOfLines={2}>{item.title}</Text>
                      <Text style={[styles.tileCount, { color: palette.secondaryText }]}>{count} packs</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {inProgress.length > 0 && category === 'all' && (
            <Section header="Continue learning">
              {inProgress.map((entry, i) => (
                <View key={entry.id}>
                  {i > 0 && <Separator />}
                  <PackRow entry={entry} progress={progress[entry.id]} />
                </View>
              ))}
            </Section>
          )}

          {category === 'all' ? (
            <PackBrowser search="" />
          ) : (
            <Section header={`${CATEGORIES.find((item) => item.id === category)?.title} · ${categoryPacks.length} packs`}>
              {categoryPacks.map((entry, i) => (
                <View key={entry.id}>
                  {i > 0 && <Separator />}
                  <PackRow entry={entry} progress={progress[entry.id]} />
                </View>
              ))}
            </Section>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 14 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  chipScroll: { marginHorizontal: -16 },
  chips: { gap: 8, paddingHorizontal: 16 },
  heading: { fontFamily: Fonts.displayBold, fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { borderRadius: 16, borderWidth: 1, padding: 10, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10 },
  tileIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontFamily: Fonts.bold, fontSize: 15, lineHeight: 18 },
  tileCount: { fontFamily: Fonts.body, fontSize: 13 },
});
