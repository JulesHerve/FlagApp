import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { PackRow } from '@/components/PackRow';
import { Section, SegmentedControl, Separator } from '@/components/ui';
import { catalog } from '@/data/catalog';
import { matchesSearch, packGroups, type PackGroup } from '@/lib/browse';
import { NICHE_INFO } from '@/lib/niche';
import { useIsLevelUnlocked, usePackProgress } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { usePurchases, productIDForLevel } from '@/services/purchases';
import { brightFor, Fonts, LEVEL_BRIGHTS, usePalette } from '@/theme';

/** Packs shown per group before "See all". */
const PREVIEW_COUNT = 6;

/** Every pack in the catalog, by category or by depth, filtered by `search`. */
export function PackBrowser({ search }: { search: string }) {
  const palette = usePalette();
  const browseMode = useAppStore((s) => s.browseMode);
  const setBrowseMode = useAppStore((s) => s.setBrowseMode);
  const progress = usePackProgress();
  const groups = packGroups(catalog, browseMode);

  return (
    <>
      <Section header="Group by" footer={browseMode === 'nicheness' ? 'From flags everyone knows to ones almost nobody does.' : undefined} plain>
        <SegmentedControl
          options={[{ value: 'category', label: 'Category' }, { value: 'nicheness', label: 'Depth' }]}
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
                  onPress={() => router.push({ pathname: '/learn/section/[id]', params: { id: group.id, mode: browseMode } })}
                  accessibilityRole="button"
                  style={styles.seeAll}>
                  <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 16 }}>See all {entries.length} packs</Text>
                </Pressable>
              </>
            )}
          </Section>
        );
      })}
    </>
  );
}

function Label({ icon, title, bright }: { icon: string; title: string; bright: string }) {
  const palette = usePalette();
  return (
    <View style={styles.label}>
      <View style={[styles.labelIcon, { backgroundColor: bright }]}>
        <Icon name={icon} size={12} color="#121316" />
      </View>
      <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 11, letterSpacing: 0.8 }}>{title.toUpperCase()}</Text>
    </View>
  );
}

function GroupHeader({ group }: { group: PackGroup }) {
  if (!group.level) return <Label icon={group.icon} title={group.title} bright={brightFor(group.id)} />;
  return <LevelHeader group={group} level={group.level} />;
}

function LevelHeader({ group, level }: { group: PackGroup; level: NonNullable<PackGroup['level']> }) {
  const palette = usePalette();
  const unlocked = useIsLevelUnlocked(level);
  const id = productIDForLevel(level);
  const price = usePurchases((s) => (id ? s.products[id]?.displayPrice : undefined));
  return (
    <View style={styles.levelHeader}>
      <Label icon={group.icon} title={group.title} bright={LEVEL_BRIGHTS[level]} />
      <View style={{ flex: 1 }} />
      {id == null ? (
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.semibold, fontSize: 13 }}>Free</Text>
      ) : unlocked ? (
        <Icon name="seal" size={16} color={palette.success} />
      ) : price ? (
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.semibold, fontSize: 13 }}>{price}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 12 },
  labelIcon: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  levelHeader: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  seeAll: { paddingHorizontal: 16, paddingVertical: 13 },
});
