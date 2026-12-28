import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { FlagCard } from '@/components/FlagCard';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { PackRow } from '@/components/PackRow';
import { ProfileButton } from '@/components/ProfileButton';
import { Mono } from '@/components/Specimen';
import { TabTitle } from '@/components/TabTitle';
import { Caption, Section, Separator } from '@/components/ui';
import { catalogEntries, catalogEntry } from '@/data/catalog';
import { CATEGORIES, categoryFlags, categoryLearned, categoryPacks, type CategoryID } from '@/data/learnCategories';
import { flagDirectory } from '@/data/directory';
import { fold } from '@/lib/answerMatcher';
import { matchesSearch } from '@/lib/browse';
import { nativeChrome } from '@/lib/nativeChrome';
import type { DirectoryFlag } from '@/lib/directory';
import { usePackProgress } from '@/state/hooks';
import { Fonts, usePalette } from '@/theme';
import { KEYBOARD_BAR } from '@/components/KeyboardBar';
import { language, onLanguageChange, t } from '@/i18n';

/** Everything searchable about a flag: its name and its pack's title. */
function readSearchText(): Map<string, string> {
  return new Map(flagDirectory.flags.map((flag) => {
    const pack = catalogEntry(flag.p);
    // In other languages the English still finds it.
    const words = language() === 'en' ? [flag.n, pack?.title] : [flag.n, pack?.title, flag.e, pack?.english];
    return [flag.a, fold(words.join(' '))];
  }));
}
let searchText = readSearchText();
onLanguageChange(() => {
  searchText = readSearchText();
});
const FLAG_RESULTS = 20;

/** Learn: browse every kind of flag, or search. */
export default function LearnScreen() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const progress = usePackProgress();
  const cardWidth = (Math.min(width, 700) - 32 - 10) / 2;

  const needle = fold(query.trim());
  const flagResults = needle ? flagDirectory.flags.filter((flag) => searchText.get(flag.a)?.includes(needle)).slice(0, FLAG_RESULTS) : [];
  const packResults = needle ? catalogEntries.filter((entry) => matchesSearch(entry, query)) : [];
  const learned = (item: CategoryID) => categoryLearned(item, progress);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.page}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled">
      {nativeChrome ? (
        <>
          {/* iOS: the system search bar (pull down to reveal it) and the You button, in the navigation bar. */}
          <Stack.SearchBar
            placeholder={t('Search a flag, place or pack')}
            autoCapitalize="none"
            onChangeText={(event) => setQuery(event.nativeEvent.text)}
            onCancelButtonPress={() => setQuery('')}
          />
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel={t('Account & settings')} onPress={() => router.push('/you/account')} />
          </Stack.Toolbar>
        </>
      ) : (
        <TabTitle
          title={t('Learn')}
          right={
            <>
              <Pressable
                onPress={() => {
                  setSearching(!searching);
                  setQuery('');
                }}
                accessibilityRole="button"
                accessibilityLabel={searching ? t('Close search') : t('Search a flag, place or pack')}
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
          <TextInput inputAccessoryViewID={KEYBOARD_BAR}
            value={query}
            onChangeText={setQuery}
            placeholder={t('Search a flag, place or pack')}
            placeholderTextColor={palette.secondaryText}
            style={[styles.searchInput, { color: palette.text }]}
            clearButtonMode="while-editing"
            autoFocus
            autoCorrect={false}
            spellCheck={false}
            accessibilityLabel={t('Search a flag, place or pack')}
          />
        </View>
      )}

      {needle ? (
        <>
          {packResults.length > 0 && (
            <Section header={t('Packs')}>
              {packResults.map((entry, i) => (
                <View key={entry.id}>
                  {i > 0 && <Separator />}
                  <PackRow entry={entry} progress={progress[entry.id]} />
                </View>
              ))}
            </Section>
          )}
          <Text style={[styles.heading, { color: palette.text }]}>{t('Flags')}</Text>
          {flagResults.length === 0 ? (
            <Caption>{t('No flags match “{query}”.', { query: query.trim() })}</Caption>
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
          <View>
            <Mono style={{ fontSize: 13, marginBottom: 6 }}>{t('Browse')}</Mono>
            {CATEGORIES.map((item) => {
              const share = learned(item.id);
              return (
                <View key={item.id}>
                  {/* The divider doubles as the category's progress: Sable for the part you've learned. */}
                  <View style={[styles.divider, { backgroundColor: palette.separator }]}>
                    <View style={{ width: `${Math.round(share * 100)}%`, height: 2, backgroundColor: palette.ink }} />
                  </View>
                  <Pressable
                    onPress={() => router.push({ pathname: '/learn/category/[id]', params: { id: item.id } })}
                    accessibilityRole="button"
                    accessibilityLabel={t.n('{title}, {n} pack, {percent} percent learned', '{title}, {n} packs, {percent} percent learned', categoryPacks[item.id].length, { title: item.title, percent: Math.round(share * 100) })}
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

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32, gap: 14 },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  heading: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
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
