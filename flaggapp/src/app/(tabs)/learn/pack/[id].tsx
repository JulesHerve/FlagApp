import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { confirmAction } from '@/services/dialogs';
import { FlagTile } from '@/components/FlagTile';
import { Icon } from '@/components/Icon';
import { ModeIcon } from '@/components/QuizParts';
import { MasteryLegend } from '@/components/MasteryLegend';
import { NicheBadge, NicheMeter } from '@/components/NicheViews';
import { PackMap } from '@/components/PackMap';
import { EmptyState, Row, Screen, Section, SegmentedControl, Separator } from '@/components/ui';
import { catalogEntry, loadPack, packLevel, showsMap, type Pack } from '@/data/catalog';
import { NICHE_INFO } from '@/lib/niche';
import { byNicheness, GAME_MODE_INFO, gameModesFor } from '@/lib/quiz';
import { compareTuples } from '@/lib/random';
import { Mastery, MASTERY_COLORS, type ReviewState } from '@/lib/srs';
import { resetPackProgress } from '@/services/activity';
import { useIsLocked, useNow, usePackMastery, usePackStates } from '@/state/hooks';
import { useLaunch } from '@/state/launch';
import { usePalette } from '@/theme';

type Sort = 'name' | 'nicheness' | 'progress';

export default function PackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = loadPack(id);
  if (!pack) {
    return <EmptyState icon="info" title="Pack unavailable" message="This pack couldn't be loaded." />;
  }
  return <PackDetail pack={pack} />;
}

function PackDetail({ pack }: { pack: Pack }) {
  const palette = usePalette();
  const level = packLevel(pack);
  const info = NICHE_INFO[level];
  const isLocked = useIsLocked(catalogEntry(pack.id));
  const mastery = usePackMastery(pack.id);
  const states = usePackStates(pack.id);
  const [sort, setSort] = useState<Sort>('name');
  const now = useNow();

  const counts = { [Mastery.New]: 0, [Mastery.Learning]: 0, [Mastery.Familiar]: 0, [Mastery.Mastered]: 0 } as Record<Mastery, number>;
  for (const region of pack.regions) counts[mastery[region.id] ?? Mastery.New] += 1;

  const openPaywall = () => router.push({ pathname: '/paywall', params: { level: String(level) } });
  const openRegion = (regionId: string) => router.push({ pathname: '/region', params: { packId: pack.id, regionId } });

  const sorted = [...pack.regions].sort((a, b) => {
    if (sort === 'nicheness') return byNicheness(a, b);
    if (sort === 'progress') return compareTuples([mastery[a.id] ?? 0, a.name], [mastery[b.id] ?? 0, b.name]);
    return 0;
  });
  const notes = [pack.disputedNote, pack.flagNote].filter((note): note is string => Boolean(note));

  return (
    <Screen>
      <Stack.Screen options={{ title: pack.title }} />

      <Section footer={info.tagline}>
        <View style={styles.levelRow}>
          <NicheBadge level={level} />
          <View style={{ flex: 1 }} />
          <NicheMeter level={level} />
        </View>
        {isLocked && (
          <>
            <Separator />
            <Row
              icon="lockOpen"
              title={`Unlock ${info.title}`}
              subtitle={`Browse for free; unlock the ${info.title} level to study and play every pack in it.`}
              onPress={openPaywall}
              chevron
            />
          </>
        )}
      </Section>

      <Section footer={showsMap(pack) ? 'Tap a region to see its flag. Pinch or use the buttons to zoom.' : undefined}>
        {showsMap(pack) && (
          <PackMap
            pack={pack}
            style={{ height: 320 }}
            fill={(region) => MASTERY_COLORS[mastery[region.id] ?? Mastery.New]}
            onTapRegion={(region) => region && openRegion(region.id)}
          />
        )}
        <MasteryLegend counts={counts} />
      </Section>

      <Section header="Study">
        <Row
          icon="cards"
          title="Flashcards"
          subtitle={studySummary(pack, states, now.getTime())}
          chevron
          onPress={() => {
            if (isLocked) return openPaywall();
            useLaunch.setState({ study: { pack, regions: pack.regions } });
            router.push('/study');
          }}
        />
      </Section>

      <Section header="Play">
        {gameModesFor(pack).map((mode, i) => (
          <View key={mode}>
            {i > 0 && <Separator />}
            <Row
              leading={<ModeIcon mode={mode} icon={GAME_MODE_INFO[mode].icon} size={32} />}
              title={GAME_MODE_INFO[mode].title}
              subtitle={GAME_MODE_INFO[mode].subtitle}
              chevron
              onPress={() => (isLocked ? openPaywall() : router.push({ pathname: '/quiz-setup', params: { packId: pack.id, mode } }))}
            />
          </View>
        ))}
      </Section>

      {notes.length > 0 && (
        <Section>
          {notes.map((note) => (
            <View key={note} style={styles.note}>
              <Icon name="info" size={16} color={palette.secondaryText} />
              <Text style={{ color: palette.secondaryText, fontSize: 13, flex: 1 }}>{note}</Text>
            </View>
          ))}
        </Section>
      )}

      <Section
        header={
          <View style={styles.flagsHeader}>
            <Text style={{ color: palette.secondaryText, fontSize: 13, marginLeft: 12 }}>FLAGS</Text>
            <SegmentedControl
              style={{ width: 230 }}
              options={[{ value: 'name', label: 'Name' }, { value: 'nicheness', label: 'Nicheness' }, { value: 'progress', label: 'Progress' }]}
              value={sort}
              onChange={setSort}
            />
          </View>
        }>
        <View style={styles.grid}>
          {sorted.map((region) => (
            <FlagTile key={region.id} region={region} mastery={mastery[region.id]} onPress={() => openRegion(region.id)} />
          ))}
        </View>
      </Section>

      <Section>
        {showsMap(pack) && (
          <>
            <Row icon="share" title="Share mastery map" onPress={() => router.push({ pathname: '/share', params: { packId: pack.id } })} />
            <Separator />
          </>
        )}
        <Row
          icon="reset"
          title="Reset progress"
          destructive
          onPress={async () => {
            if (await confirmAction(`Reset progress for ${pack.title}?`, 'Your favourites are kept.', 'Reset')) resetPackProgress(pack.id);
          }}
        />
      </Section>

      <Section header="Sources">
        {pack.attribution.map((line) => (
          <Text key={line} style={[styles.source, { color: palette.secondaryText }]}>{line}</Text>
        ))}
      </Section>
    </Screen>
  );
}

function studySummary(pack: Pack, states: Record<string, ReviewState>, now: number): string {
  const due = pack.regions.filter((r) => states[r.id]?.lastReviewed != null && states[r.id].due <= now).length;
  const fresh = pack.regions.filter((r) => states[r.id]?.lastReviewed == null).length;
  if (due === 0 && fresh === 0) return 'All caught up. Review upcoming cards.';
  if (due === 0) return `${fresh} new`;
  if (fresh === 0) return `${due} due for review`;
  return `${due} due · ${fresh} new`;
}

const styles = StyleSheet.create({
  levelRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  note: { flexDirection: 'row', gap: 8, padding: 14 },
  flagsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', padding: 6 },
  source: { fontSize: 12, paddingHorizontal: 16, paddingVertical: 8 },
});
