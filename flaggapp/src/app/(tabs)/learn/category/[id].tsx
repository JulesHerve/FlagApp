import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { PackRow } from '@/components/PackRow';
import { Mono } from '@/components/Specimen';
import { EmptyState, Section, Separator } from '@/components/ui';
import { categoryByID, categoryLearned, categoryPacks } from '@/data/learnCategories';
import { nativeChrome } from '@/lib/nativeChrome';
import { tierForPack, type TierID } from '@/services/purchases';
import { usePackProgress } from '@/state/hooks';
import { usePalette } from '@/theme';

const TIER_RANK: Record<TierID, number> = { free: 0, uncommon: 1, niche: 2 };

/**
 * One kind of flag in Learn (Countries, Historical…): its packs. A page of its own, so the
 * navigation bar has a back button, and tapping Learn in the tab bar comes back here first.
 */
export default function CategoryScreen() {
  const palette = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const progress = usePackProgress();
  const category = categoryByID(id);
  if (!category) return <EmptyState icon="info" title="Not found" message="This kind of flag couldn't be found." />;
  // Free packs first, then Uncommon, then Niche; alphabetical within each.
  const packs = [...categoryPacks[category.id]].sort((a, b) => TIER_RANK[tierForPack(a.id).id] - TIER_RANK[tierForPack(b.id).id]);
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
      <Mono style={{ fontSize: 13 }}>{`${packs.length} pack${packs.length === 1 ? '' : 's'} · ${learned}% learned`}</Mono>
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
