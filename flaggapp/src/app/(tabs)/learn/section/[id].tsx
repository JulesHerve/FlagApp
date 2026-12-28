import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { PackRow } from '@/components/PackRow';
import { Screen, Section, Separator } from '@/components/ui';
import { catalog } from '@/data/catalog';
import { matchesSearch, packGroups, type BrowseMode } from '@/lib/browse';
import { NICHE_INFO } from '@/lib/niche';
import { usePackProgress } from '@/state/hooks';
import { usePalette } from '@/theme';
import { KEYBOARD_BAR } from '@/components/KeyboardBar';
import { t } from '@/i18n';

/** Every pack in one group of the Learn tab. */
export default function SectionScreen() {
  const palette = usePalette();
  const { id, mode } = useLocalSearchParams<{ id: string; mode?: BrowseMode }>();
  const [search, setSearch] = useState('');
  const progress = usePackProgress();
  const group = packGroups(catalog, mode === 'nicheness' ? 'nicheness' : 'category').find((g) => g.id === id);
  const entries = (group?.packs ?? []).filter((entry) => matchesSearch(entry, search));

  return (
    <Screen>
      <Stack.Screen options={{ title: group?.title ?? t('Packs') }} />
      <TextInput inputAccessoryViewID={KEYBOARD_BAR}
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
        spellCheck={false}
        autoCapitalize="none"
        placeholder={t('Search')}
        placeholderTextColor={palette.secondaryText}
        style={[styles.search, { backgroundColor: palette.fill, color: palette.text }]}
        accessibilityLabel={t('Search')}
      />
      <Section footer={group?.level ? NICHE_INFO[group.level].tagline : undefined}>
        {entries.map((entry, i) => (
          <View key={entry.id}>
            {i > 0 && <Separator />}
            <PackRow entry={entry} progress={progress[entry.id]} />
          </View>
        ))}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 17, marginBottom: 16 },
});
