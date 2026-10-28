import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { EmptyState, ProgressBar, Screen, Section } from '@/components/ui';
import { catalogEntry } from '@/data/catalog';
import { directoryFlag, flagDirectory } from '@/data/locker';
import { dexNumber, levelOf, type Catch, type DirectoryFlag } from '@/lib/locker';
import { NICHE_INFO } from '@/lib/niche';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** One pack's page of the Flagdex: every flag in it, caught ones in colour. */
export default function DexScreen() {
  const palette = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const catches = useAppStore((s) => s.catches);
  const entry = catalogEntry(id);
  const assets = flagDirectory.packs[id];
  if (!entry || !assets) return <EmptyState icon="info" title="Pack unavailable" message="This pack couldn't be loaded." />;

  // The latest catch of each flag.
  const latest = new Map<string, Catch>();
  for (const item of Object.values(catches)) {
    const current = latest.get(item.asset);
    if (!current || item.caughtAt > current.caughtAt) latest.set(item.asset, item);
  }
  const flags = assets
    .map((asset) => directoryFlag(asset))
    .filter((flag): flag is DirectoryFlag => Boolean(flag))
    .sort((a, b) => (a.k || Infinity) - (b.k || Infinity) || a.n.localeCompare(b.n));
  const caught = flags.filter((flag) => latest.has(flag.a)).length;

  const open = (flag: DirectoryFlag) => {
    const item = latest.get(flag.a);
    if (item) router.push({ pathname: '/shelf/catch/[id]', params: { id: item.id } });
    else router.push({ pathname: '/region', params: { packId: flag.p, regionId: flag.r } });
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: entry.title }} />
      <Section footer="Tap a flag you haven’t spotted to learn it, so you’ll know it when you see it.">
        <View style={styles.summary}>
          <Text style={{ color: palette.text, fontSize: 17, fontFamily: Fonts.semibold }}>{caught} of {flags.length} spotted</Text>
          <ProgressBar value={flags.length ? caught / flags.length : 0} color={caught === flags.length ? palette.success : undefined} height={6} />
        </View>
      </Section>
      <View style={styles.grid}>
        {flags.map((flag) => {
          const isCaught = latest.has(flag.a);
          const color = NICHE_INFO[levelOf(flag)].color;
          return (
            <Pressable
              key={flag.a}
              onPress={() => open(flag)}
              accessibilityRole="button"
              accessibilityLabel={`${dexNumber(flag)} ${flag.n}, ${isCaught ? 'spotted' : 'not spotted yet'}`}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: palette.card, borderColor: isCaught ? color : 'transparent', opacity: pressed ? 0.6 : 1 },
              ]}>
              <View style={{ opacity: isCaught ? 1 : 0.25 }}>
                <FlagImage flag={{ asset: flag.a }} width={84} height={56} />
              </View>
              {!isCaught && (
                <View style={styles.unknown}>
                  <Icon name="question" size={22} color={palette.secondaryText} />
                </View>
              )}
              <Text style={{ color: isCaught ? palette.text : palette.tertiaryText, fontSize: 10, fontFamily: Fonts.monoBold }}>
                {dexNumber(flag)}
              </Text>
              <Text style={{ color: isCaught ? palette.text : palette.secondaryText, fontSize: 12, textAlign: 'center' }} numberOfLines={2}>
                {flag.n}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { padding: 16, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  tile: { width: '31.5%', alignItems: 'center', gap: 3, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 12, borderWidth: 2 },
  unknown: { position: 'absolute', top: 26, alignSelf: 'center' },
});
