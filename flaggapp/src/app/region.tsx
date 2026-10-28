import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FavouriteButton } from '@/components/FavouriteButton';
import { FlagImage } from '@/components/FlagImage';
import { NicheSummary } from '@/components/NicheViews';
import { PackMap } from '@/components/PackMap';
import { EmptyState, Row, Screen, Section, Separator, ValueRow } from '@/components/ui';
import { catalog, findRegion, loadPack, regionKey, showsMap } from '@/data/catalog';
import { directoryFlag } from '@/data/locker';
import type { Catch } from '@/lib/locker';
import { MASTERY_TITLES, masteryOf } from '@/lib/srs';
import { useAppStore } from '@/state/store';
import { MapPalette, usePalette } from '@/theme';

/** Everything about one flag: names, notes, nicheness, progress and where it is on the map. */
export default function RegionScreen() {
  const palette = usePalette();
  const { packId, regionId } = useLocalSearchParams<{ packId: string; regionId: string }>();
  const pack = loadPack(packId);
  const region = findRegion(packId, regionId);
  const record = useAppStore((s) => s.reviews[regionKey(packId, regionId)]);
  const catches = useAppStore((s) => s.catches);

  if (!pack || !region) return <EmptyState icon="info" title="Flag not found" message="This flag couldn't be loaded." />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: region.name,
          headerLeft: () => <FavouriteButton packID={pack.id} regionID={region.id} />,
          headerRight: () => (
            <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={10}>
              <Text style={{ color: palette.tint, fontSize: 17, fontWeight: '600' }}>Done</Text>
            </Pressable>
          ),
        }}
      />
      <View style={styles.hero}>
        <FlagImage flag={region.flag} width={300} height={180} cornerRadius={6} />
        <Text style={[styles.name, { color: palette.text }]}>{region.name}</Text>
        {region.localName ? <Text style={{ color: palette.secondaryText, fontSize: 20 }}>{region.localName}</Text> : null}
        <Text style={{ color: palette.secondaryText, fontSize: 14 }}>{pack.title}</Text>
      </View>

      {Boolean(region.aliases?.length || region.note) && (
        <Section>
          {region.aliases?.length ? <ValueRow label="Also known as" value={region.aliases.slice(0, 4).join(', ')} /> : null}
          {region.aliases?.length && region.note ? <Separator /> : null}
          {region.note ? <Text style={[styles.note, { color: palette.secondaryText }]}>{region.note}</Text> : null}
        </Section>
      )}

      {region.niche != null && (
        <Section header="Nicheness">
          <View style={{ padding: 16 }}>
            <NicheSummary score={region.niche} rank={region.nicheRank} total={catalog.rankedFlags} />
          </View>
        </Section>
      )}

      <Section header="Your progress">
        <ValueRow label="Status" value={MASTERY_TITLES[masteryOf(record)]} />
        {record && (
          <>
            <Separator />
            <ValueRow label="Correct" value={String(record.correct)} />
            <Separator />
            <ValueRow label="Missed" value={String(record.incorrect)} />
            <Separator />
            <ValueRow label="Next review" value={new Date(record.due).toLocaleDateString()} />
          </>
        )}
      </Section>

      <LockerSection asset={region.flag.asset} catches={Object.values(catches)} />

      {showsMap(pack) && (
        <Section header="On the map">
          <PackMap
            pack={pack}
            style={{ height: 240 }}
            focus={region}
            fill={(r) => (r.id === region.id ? MapPalette.selected : MapPalette.region)}
          />
        </Section>
      )}
    </Screen>
  );
}

/** Whether this flag is in the Flag Locker, with a way to catch it. */
function LockerSection({ asset, catches }: { asset: string | undefined; catches: Catch[] }) {
  if (!asset || !directoryFlag(asset)) return null;
  const mine = catches.filter((item) => item.asset === asset).sort((a, b) => b.caughtAt - a.caughtAt);
  const latest = mine[0];
  return (
    <Section header="Flag Locker" footer={latest ? undefined : 'Spotted this flag in real life? Photograph it to add it to your locker.'}>
      {latest && (
        <>
          <Row
            icon="locker"
            title={`Caught ${mine.length === 1 ? 'once' : `${mine.length} times`}`}
            subtitle={`Last on ${new Date(latest.caughtAt).toLocaleDateString()}${latest.place ? ` in ${latest.place}` : ''}`}
            chevron
            onPress={() => {
              router.dismissAll();
              router.navigate({ pathname: '/locker/catch/[id]', params: { id: latest.id } });
            }}
          />
          <Separator />
        </>
      )}
      <Row
        icon="camera"
        title={latest ? 'Catch it again' : 'Catch this flag'}
        onPress={() => router.push({ pathname: '/catch-flag', params: { asset } })}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingVertical: 16 },
  name: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  note: { fontSize: 15, padding: 16 },
});
