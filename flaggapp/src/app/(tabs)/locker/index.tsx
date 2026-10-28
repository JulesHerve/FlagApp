import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CatchCard } from '@/components/CatchCard';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { RarityBadge } from '@/components/NicheViews';
import { Button, ProgressBar, Row, Screen, Section, Separator } from '@/components/ui';
import { catalog } from '@/data/catalog';
import { flagDirectory } from '@/data/locker';
import { lockerSummary } from '@/lib/locker';
import { formatCount, NICHE_INFO, NICHE_LEVELS } from '@/lib/niche';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

const RECENT_COUNT = 10;

/** The Flag Locker: flags photographed in the wild, collected like trading cards. */
export default function LockerScreen() {
  const palette = usePalette();
  const catches = useAppStore((s) => s.catches);
  const all = Object.values(catches).sort((a, b) => b.caughtAt - a.caughtAt);
  const summary = lockerSummary(all, flagDirectory);
  const catchFlag = (source: 'camera' | 'library') => router.push({ pathname: '/catch-flag', params: { source } });

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => catchFlag('camera')} accessibilityRole="button" accessibilityLabel="Take a photo" hitSlop={10}>
              <Icon name="camera" size={22} color={palette.tint} />
            </Pressable>
          ),
        }}
      />

      <View style={[styles.hero, { backgroundColor: palette.card }]}>
        <View style={styles.heroCount}>
          <Text style={[styles.count, { color: palette.text }]}>{formatCount(summary.caught.size)}</Text>
          <Text style={{ color: palette.secondaryText, fontSize: 17 }}>/ {formatCount(summary.total)} caught</Text>
        </View>
        <ProgressBar value={summary.caught.size / summary.total} height={8} />
        <Text style={{ color: palette.secondaryText, fontSize: 15 }}>
          {all.length === 0
            ? 'Spot a flag out in the world (on a building, a boat, at a festival), photograph it and add it to your locker. Can you catch them all?'
            : `${formatCount(all.length)} photo${all.length === 1 ? '' : 's'} · ${summary.completedPacks} pack${summary.completedPacks === 1 ? '' : 's'} complete`}
        </Text>
        <Button title="Take a photo" icon="camera" onPress={() => catchFlag('camera')} />
        <Button title="Choose from photos" icon="photo" kind="bordered" onPress={() => catchFlag('library')} />
      </View>

      {all.length > 0 && (
        <Section header="Recent catches" plain>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recent}>
            {all.slice(0, RECENT_COUNT).map((item) => (
              <CatchCard key={item.id} item={item} onPress={() => router.push({ pathname: '/locker/catch/[id]', params: { id: item.id } })} />
            ))}
          </ScrollView>
        </Section>
      )}

      <Section header="Rarity" footer="Rarity is a flag’s nicheness: the less known the flag, the rarer the catch.">
        {NICHE_LEVELS.map((level, i) => {
          const { caught, total } = summary.byRarity[level];
          return (
            <View key={level}>
              {i > 0 && <Separator />}
              <View style={styles.rarityRow} accessible accessibilityLabel={`${NICHE_INFO[level].title}: ${caught} of ${total} caught`}>
                <View style={{ width: 110 }}>
                  <RarityBadge level={level} />
                </View>
                <ProgressBar value={total ? caught / total : 0} color={NICHE_INFO[level].color} style={{ flex: 1 }} />
                <Text style={[styles.fraction, { color: palette.secondaryText }]}>{caught} / {formatCount(total)}</Text>
              </View>
            </View>
          );
        })}
      </Section>

      {catalog.sections.map((section) => {
        const packs = section.packs.filter((entry) => summary.packs[entry.id]);
        if (packs.length === 0) return null;
        return (
          <Section key={section.id} header={`Flagdex · ${section.title}`}>
            {packs.map((entry, i) => {
              const { caught, total } = summary.packs[entry.id];
              const complete = caught === total;
              return (
                <View key={entry.id}>
                  {i > 0 && <Separator />}
                  <Row
                    onPress={() => router.push({ pathname: '/locker/dex/[id]', params: { id: entry.id } })}
                    accessibilityLabel={`${entry.title}, ${caught} of ${total} caught`}
                    chevron>
                    <View style={styles.packRow}>
                      {entry.countryFlag ? (
                        <FlagImage flag={{ asset: entry.countryFlag }} width={36} height={24} cornerRadius={3} />
                      ) : (
                        <View style={{ width: 36, alignItems: 'center' }}>
                          <Icon name="globe" size={22} color={palette.tint} />
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={{ color: palette.text, fontSize: 16 }} numberOfLines={1}>{entry.title}</Text>
                        <ProgressBar value={caught / total} color={complete ? palette.success : undefined} />
                      </View>
                      {complete ? (
                        <Icon name="checkmarkCircle" size={18} color={palette.success} />
                      ) : (
                        <Text style={[styles.fraction, { color: palette.secondaryText }]}>{caught} / {total}</Text>
                      )}
                    </View>
                  </Row>
                </View>
              );
            })}
          </Section>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 16, padding: 16, gap: 12, marginBottom: 20 },
  heroCount: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  count: { fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] },
  recent: { gap: 10, paddingHorizontal: 2 },
  rarityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  fraction: { fontSize: 14, fontVariant: ['tabular-nums'], minWidth: 56, textAlign: 'right' },
  packRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
