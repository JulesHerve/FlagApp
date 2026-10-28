import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { PackBrowser } from '@/components/PackBrowser';
import { Chip, Mono } from '@/components/Specimen';
import { EmptyState, SegmentedControl } from '@/components/ui';
import { catalogEntry } from '@/data/catalog';
import { flagDirectory } from '@/data/locker';
import { fold } from '@/lib/answerMatcher';
import { levelOf, type DirectoryFlag } from '@/lib/locker';
import { NICHE_INFO, NICHE_LEVELS, NicheLevel } from '@/lib/niche';
import { Fonts, usePalette } from '@/theme';

type View_ = 'flags' | 'packs';

const GAP = 10;
const PADDING = 16;

/** Everything searchable about a flag: its name and its pack ("Brittany", "France — Regions"). */
const searchText = new Map(flagDirectory.flags.map((flag) => [flag.a, fold(`${flag.n} ${catalogEntry(flag.p)?.title ?? ''}`)]));

/** The Atlas: every flag, filtered by how deep you want to go, or every pack. */
export default function AtlasScreen() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<View_>('flags');
  const [query, setQuery] = useState('');
  const [depth, setDepth] = useState<NicheLevel>(NicheLevel.Mainstream);
  const cardWidth = (Math.min(width, 700) - PADDING * 2 - GAP) / 2;

  const needle = fold(query.trim());
  const flags = flagDirectory.flags.filter(
    (flag) => levelOf(flag) >= depth && (!needle || (searchText.get(flag.a) ?? '').includes(needle)),
  );

  const header = (
    <View style={styles.header}>
      <View style={[styles.search, { backgroundColor: palette.card }]}>
        <Icon name="magnifier" size={16} color={palette.secondaryText} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={mode === 'flags' ? 'Search a flag or place' : 'Search packs'}
          placeholderTextColor={palette.secondaryText}
          style={[styles.searchInput, { color: palette.text }]}
          clearButtonMode="while-editing"
          autoCorrect={false}
          accessibilityLabel={mode === 'flags' ? 'Search a flag or place' : 'Search packs'}
        />
      </View>
      <SegmentedControl
        options={[{ value: 'flags', label: 'Flags' }, { value: 'packs', label: 'Packs' }]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'flags' && (
        <>
          <View style={styles.depthHeader}>
            <Mono>HOW DEEP?</Mono>
            <Text style={{ fontFamily: Fonts.body, fontSize: 12, color: palette.secondaryText }}>
              {depth === NicheLevel.UltraNiche ? 'Singular only' : `${NICHE_INFO[depth].title} and deeper`} · {flags.length}
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ marginHorizontal: -PADDING }}>
            {NICHE_LEVELS.map((level) => (
              <Chip key={level} label={NICHE_INFO[level].title} selected={level === depth} onPress={() => setDepth(level)} />
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );

  if (mode === 'packs') {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: palette.background }}
        contentContainerStyle={{ padding: PADDING, paddingBottom: 48 }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled">
        {header}
        <PackBrowser search={query} />
      </ScrollView>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={{ padding: PADDING, paddingBottom: 48 }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      data={flags}
      keyExtractor={(flag) => flag.a}
      numColumns={2}
      columnWrapperStyle={{ gap: GAP }}
      ItemSeparatorComponent={Spacer}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState icon="magnifier" title="No flags found" message="Try another name, or a shallower depth." />}
      initialNumToRender={8}
      windowSize={7}
      renderItem={({ item }: { item: DirectoryFlag }) => (
        <FlagCard flag={item} width={cardWidth} onPress={() => router.push({ pathname: '/region', params: { packId: item.p, regionId: item.r } })} />
      )}
    />
  );
}

function Spacer() {
  return <View style={{ height: GAP }} />;
}

const styles = StyleSheet.create({
  header: { gap: 12, marginBottom: 14 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  depthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  chips: { gap: 8, paddingHorizontal: PADDING },
});
