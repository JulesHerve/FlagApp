import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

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
import { Fonts, usePalette } from '@/theme';

/** Learn by kind of flag. Each filter shows the packs of one or more niches (src/lib/niches.ts). */
const CATEGORIES = [
  { id: 'all', title: 'All', niches: [] },
  { id: 'countries', title: 'Countries', niches: ['countries'] },
  { id: 'states', title: 'States & provinces', niches: ['states'] },
  { id: 'counties', title: 'Counties & shires', niches: ['counties'] },
  { id: 'towns', title: 'Cities & towns', niches: ['towns'] },
  { id: 'islands', title: 'Islands', niches: ['islands'] },
  { id: 'lost', title: 'Historical', niches: ['lost'] },
  { id: 'peoples', title: 'Peoples & disputed lands', niches: ['peoples'] },
  { id: 'organisations', title: 'Organisations & international', niches: ['organisations', 'signals'] },
  { id: 'heads', title: 'Heads of state', niches: ['royals'] },
  { id: 'bonus', title: 'Bonus', niches: ['micronations', 'pirates'] },
  { id: 'design', title: 'Flags by design', niches: ['design'] },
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
      <View style={[styles.search, { backgroundColor: palette.card }]}>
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
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  chipScroll: { marginHorizontal: -16 },
  chips: { gap: 8, paddingHorizontal: 16 },
  heading: { fontFamily: Fonts.displayBold, fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
