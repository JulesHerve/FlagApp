import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { PackRow } from '@/components/PackRow';
import { Mono } from '@/components/Specimen';
import { EmptyState, Section, Separator } from '@/components/ui';
import { categoryByID, categoryLearned, categoryPacks } from '@/data/learnCategories';
import { t } from '@/i18n';
import { nativeChrome } from '@/lib/nativeChrome';
import { usePackProgress } from '@/state/hooks';
import { usePalette } from '@/theme';

/**
 * One kind of flag in Learn (Countries, Historical…): its packs. A page of its own, so the
 * navigation bar has a back button, and tapping Learn in the tab bar comes back here first.
 */
export default function CategoryScreen() {
  const palette = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const progress = usePackProgress();
  const category = categoryByID(id);
  if (!category) return <EmptyState icon="info" title={t('Not found')} message={t('This kind of flag couldn\'t be found.')} />;
  const packs = categoryPacks[category.id];
  const learned = Math.round(categoryLearned(category.id, progress) * 100);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
      contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen
        options={nativeChrome
          ? { title: category.title, headerLargeTitle: true, headerTransparent: true, headerStyle: { backgroundColor: 'transparent' } }
          : { title: category.title }}
      />
      <Mono style={{ fontSize: 13 }}>{t.n('{n} pack · {learned}% learned', '{n} packs · {learned}% learned', packs.length, { learned })}</Mono>
      <Section>
        {packs.map((entry, i) => (
          <View key={entry.id}>
            {i > 0 && <Separator />}
            <PackRow entry={entry} progress={progress[entry.id]} />
          </View>
        ))}
      </Section>
    </ScrollView>
  );
}
