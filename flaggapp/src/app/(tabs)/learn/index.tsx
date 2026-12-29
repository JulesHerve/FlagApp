import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlagCard } from '@/components/FlagCard';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { PackRow } from '@/components/PackRow';
import { ProfileButton } from '@/components/ProfileButton';
import { TabScreen } from '@/components/TabTitle';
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
  const [pageHeight, setPageHeight] = useState(0);
  // On iOS the page runs on under the tab bar.
  const tabBar = useSafeAreaInsets().bottom * (nativeChrome ? 1 : 0);
  const progress = usePackProgress();
  const cardWidth = (Math.min(width, 700) - 32 - 10) / 2;

  const needle = fold(query.trim());
  const flagResults = needle ? flagDirectory.flags.filter((flag) => searchText.get(flag.a)?.includes(needle)).slice(0, FLAG_RESULTS) : [];
  const packResults = needle ? catalogEntries.filter((entry) => matchesSearch(entry, query)) : [];
  const learned = (item: CategoryID) => categoryLearned(item, progress);

  return (
    <TabScreen
      title={t('Learn')}
      right={<ProfileButton />}
      below={
        <View style={[styles.search, { backgroundColor: palette.card }]}>
          <Icon name="magnifier" size={16} color={palette.secondaryText} />
          <TextInput inputAccessoryViewID={KEYBOARD_BAR}
            value={query}
            onChangeText={setQuery}
            placeholder={t('Search a flag, place or pack')}
            placeholderTextColor={palette.secondaryText}
            style={[styles.searchInput, { color: palette.text }]}
            clearButtonMode="while-editing"
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="search"
            accessibilityLabel={t('Search a flag, place or pack')}
          />
        </View>
      }
      onLayout={(event) => setPageHeight(event.nativeEvent.layout.height)}
      contentContainerStyle={[styles.page, !needle && { gap: 6, paddingVertical: 10, minHeight: Math.floor(pageHeight - tabBar) }]}
      // The kinds of flag fill the page exactly, so it holds still. It only scrolls for search
      // results, or when large text makes the rows taller than the screen.
      alwaysBounceVertical={needle !== ''}
      automaticallyAdjustKeyboardInsets={needle !== ''}>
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
        CATEGORIES.map((item) => {
          const share = learned(item.id);
          return (
            <Pressable
              key={item.id}
              onPress={() => router.push({ pathname: '/learn/category/[id]', params: { id: item.id } })}
              accessibilityRole="button"
              accessibilityLabel={t.n('{title}, {n} pack, {percent} percent learned', '{title}, {n} packs, {percent} percent learned', categoryPacks[item.id].length, { title: item.title, percent: Math.round(share * 100) })}
              style={({ pressed }) => [styles.category, { backgroundColor: palette.card, borderColor: palette.separator, opacity: pressed ? 0.6 : 1 }]}>
              <FlagStack flags={categoryFlags[item.id]} />
              <Text style={[styles.categoryName, { color: palette.text }]} numberOfLines={2}>{item.title}</Text>
              <View style={[styles.count, { backgroundColor: palette.tintFill }]}>
                <Text maxFontSizeMultiplier={1.4} style={[styles.countText, { color: palette.onTint }]}>{categoryPacks[item.id].length}</Text>
              </View>
              {/* Along the bottom: how much of it you've learned. */}
              <View style={[styles.learned, { backgroundColor: palette.fill }]}>
                <View style={{ width: `${Math.round(share * 100)}%`, height: '100%', backgroundColor: palette.tintFill }} />
              </View>
            </Pressable>
          );
        })
      )}
    </TabScreen>
  );
}

/** Three small framed flags, overlapping a little. */
function FlagStack({ flags }: { flags: DirectoryFlag[] }) {
  return (
    <View style={styles.stack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {flags.map((flag, i) => (
        <View key={flag.a} style={[styles.stackFlag, { marginLeft: i === 0 ? 0 : -8, zIndex: 3 - i }]}>
          <FlagImage flag={{ asset: flag.a }} width={30} height={20} cornerRadius={0} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32, gap: 14 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  heading: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  category: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 2, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  categoryName: { flex: 1, fontFamily: Fonts.bold, fontSize: 18, lineHeight: 21, letterSpacing: -0.3 },
  count: { minWidth: 34, height: 26, borderRadius: 13, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center' },
  countText: { fontFamily: Fonts.bold, fontSize: 14, fontVariant: ['tabular-nums'] },
  learned: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 4 },
  stack: { flexDirection: 'row', width: 83 },
  stackFlag: {
    backgroundColor: '#FFFFFF', padding: 1.5,
    shadowColor: '#000000', shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
});
