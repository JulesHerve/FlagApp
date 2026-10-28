import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { PackRow } from '@/components/PackRow';
import { DailyChallengeCard, FlagOfTheDayCard } from '@/components/TodayCards';
import { Screen, Section, SegmentedControl, Separator } from '@/components/ui';
import { catalog } from '@/data/catalog';
import { matchesSearch, packGroups, type PackGroup } from '@/lib/browse';
import { NICHE_INFO } from '@/lib/niche';
import { useIsLevelUnlocked, usePackProgress } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { usePurchases, productIDForLevel } from '@/services/purchases';
import { usePalette } from '@/theme';

/** Packs shown per group before "See all". */
const PREVIEW_COUNT = 6;

/** The Learn tab: today's challenge and flag, then every pack in the catalog. */
export default function LearnScreen() {
  const palette = usePalette();
  const [search, setSearch] = useState('');
  const browseMode = useAppStore((s) => s.browseMode);
  const setBrowseMode = useAppStore((s) => s.setBrowseMode);
  const progress = usePackProgress();
  const groups = packGroups(catalog, browseMode);

  return (
    <Screen>
      <View style={[styles.search, { backgroundColor: palette.fill }]}>
        <Icon name="magnifier" size={16} color={palette.secondaryText} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search packs"
          placeholderTextColor={palette.secondaryText}
          style={[styles.searchInput, { color: palette.text }]}
          clearButtonMode="while-editing"
          autoCorrect={false}
          accessibilityLabel="Search packs"
        />
      </View>

      {!search && (
        <Section header={<Label icon="sun" title="Today" />}>
          <DailyChallengeCard />
          <Separator />
          <FlagOfTheDayCard />
        </Section>
      )}

      <Section header="Browse by" footer={browseMode === 'nicheness' ? 'From flags everyone knows to ones almost nobody does.' : undefined} plain>
        <SegmentedControl
          options={[{ value: 'category', label: 'Category' }, { value: 'nicheness', label: 'Nicheness' }]}
          value={browseMode}
          onChange={setBrowseMode}
        />
      </Section>

      {groups.map((group) => {
        const entries = group.packs.filter((entry) => matchesSearch(entry, search));
        if (entries.length === 0) return null;
        const shown = search ? entries : entries.slice(0, PREVIEW_COUNT);
        return (
          <Section
            key={group.id}
            header={<GroupHeader group={group} />}
            footer={group.level ? NICHE_INFO[group.level].tagline : undefined}>
            {shown.map((entry, i) => (
              <View key={entry.id}>
                {i > 0 && <Separator />}
                <PackRow entry={entry} progress={progress[entry.id]} />
              </View>
            ))}
            {shown.length < entries.length && (
              <>
                <Separator />
                <Pressable
                  onPress={() => router.push({ pathname: '/section/[id]', params: { id: group.id, mode: browseMode } })}
                  accessibilityRole="button"
                  style={styles.seeAll}>
                  <Text style={{ color: palette.tint, fontSize: 17 }}>See all {entries.length} packs</Text>
                </Pressable>
              </>
            )}
          </Section>
        );
      })}
    </Screen>
  );
}

function Label({ icon, title, color }: { icon: string; title: string; color?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.label}>
      <Icon name={icon} size={14} color={color ?? palette.secondaryText} />
      <Text style={{ color: color ?? palette.secondaryText, fontSize: 13, fontWeight: '600' }}>{title.toUpperCase()}</Text>
    </View>
  );
}

function GroupHeader({ group }: { group: PackGroup }) {
  if (!group.level) return <Label icon={group.icon} title={group.title} />;
  return <LevelHeader group={group} level={group.level} />;
}

function LevelHeader({ group, level }: { group: PackGroup; level: NonNullable<PackGroup['level']> }) {
  const palette = usePalette();
  const unlocked = useIsLevelUnlocked(level);
  const id = productIDForLevel(level);
  const price = usePurchases((s) => (id ? s.products[id]?.displayPrice : undefined));
  return (
    <View style={styles.levelHeader}>
      <Label icon={group.icon} title={group.title} color={NICHE_INFO[level].color} />
      <View style={{ flex: 1 }} />
      {id == null ? (
        <Text style={{ color: palette.secondaryText, fontSize: 13 }}>Free</Text>
      ) : unlocked ? (
        <Icon name="seal" size={16} color={palette.success} />
      ) : price ? (
        <Text style={{ color: palette.secondaryText, fontSize: 13 }}>{price}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 10, marginBottom: 16 },
  searchInput: { flex: 1, fontSize: 17, paddingVertical: 9 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 12 },
  levelHeader: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  seeAll: { paddingHorizontal: 16, paddingVertical: 13 },
});
