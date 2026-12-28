import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { confirmAction } from '@/services/dialogs';
import { FlagTile } from '@/components/FlagTile';
import { Icon } from '@/components/Icon';
import { MasteryLegend } from '@/components/MasteryLegend';
import { DepthTag } from '@/components/Specimen';
import { Button, EmptyState, Row, Screen, Section, SegmentedControl } from '@/components/ui';
import { loadPack, packLevel, type Pack } from '@/data/catalog';
import { locale, t } from '@/i18n';
import { NICHE_INFO } from '@/lib/niche';
import { byNicheness } from '@/lib/quiz';
import { compareTuples } from '@/lib/random';
import { Mastery, type ReviewState } from '@/lib/srs';
import { resetPackProgress } from '@/services/activity';
import { useNow, usePackMastery, usePackStates } from '@/state/hooks';
import { usePalette } from '@/theme';

type Sort = 'name' | 'nicheness' | 'progress';

export default function PackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = loadPack(id);
  if (!pack) {
    return <EmptyState icon="info" title={t('Pack unavailable')} message={t('This pack couldn\'t be loaded.')} />;
  }
  return <PackDetail pack={pack} />;
}

function PackDetail({ pack }: { pack: Pack }) {
  const palette = usePalette();
  const level = packLevel(pack);
  const info = NICHE_INFO[level];
  const mastery = usePackMastery(pack.id);
  const states = usePackStates(pack.id);
  const [sort, setSort] = useState<Sort>('name');
  const [descending, setDescending] = useState(false);
  const now = useNow();

  const counts = { [Mastery.New]: 0, [Mastery.Learning]: 0, [Mastery.Familiar]: 0, [Mastery.Mastered]: 0 } as Record<Mastery, number>;
  for (const region of pack.regions) counts[mastery[region.id] ?? Mastery.New] += 1;

  const openRegion = (regionId: string) => router.push({ pathname: '/region', params: { packId: pack.id, regionId } });

  const sorted = [...pack.regions].sort((a, b) => {
    const order = sort === 'nicheness'
      ? byNicheness(a, b)
      : sort === 'progress'
        ? compareTuples([mastery[a.id] ?? 0, a.name], [mastery[b.id] ?? 0, b.name])
        : a.name.localeCompare(b.name, locale());
    return descending ? -order : order;
  });
  const arrow = (value: Sort) => (sort === value ? (descending ? ' ↓' : ' ↑') : '');
  // Tap the chosen sort again to flip it between ascending and descending.
  const chooseSort = (value: Sort) => {
    if (value === sort) setDescending(!descending);
    else {
      setSort(value);
      setDescending(false);
    }
  };
  const notes = [pack.disputedNote, pack.flagNote].filter((note): note is string => Boolean(note));

  return (
    <Screen>
      <Stack.Screen options={{ title: pack.title }} />

      <Section>
        {/* The pack's level (just the word) and your progress, side by side. */}
        <View style={styles.levelRow}>
          <DepthTag label={info.title} level={level} size="small" />
          <MasteryLegend counts={counts} compact style={{ flex: 1 }} />
        </View>
      </Section>

      <View style={styles.learn}>
        <Button
          title={t('Learn')}
          icon="learn"
          onPress={() => router.push({ pathname: '/quiz-setup', params: { packId: pack.id } })}
        />
        <Text style={[styles.learnHint, { color: palette.secondaryText }]}>{studySummary(pack, states, now.getTime())}</Text>
      </View>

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
            <Text style={{ color: palette.secondaryText, fontSize: 13, marginLeft: 12 }}>{t('FLAGS')}</Text>
            <SegmentedControl
              style={{ width: 250 }}
              options={[{ value: 'name', label: `${t('Name')}${arrow('name')}` }, { value: 'nicheness', label: `${t('Nicheness')}${arrow('nicheness')}` }, { value: 'progress', label: `${t('Progress')}${arrow('progress')}` }]}
              value={sort}
              onChange={chooseSort}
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
        <Row
          icon="reset"
          title={t('Reset progress')}
          destructive
          onPress={async () => {
            if (await confirmAction(t('Reset progress for {title}?', { title: pack.title }), t('Your favourites are kept.'), t('Reset'))) resetPackProgress(pack.id);
          }}
        />
      </Section>

      <Section header={t('Sources')}>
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
  if (due === 0 && fresh === 0) return t('All caught up.');
  if (due === 0) return t('{fresh} new', { fresh });
  if (fresh === 0) return t('{due} due for review', { due });
  return t('{due} due · {fresh} new', { due, fresh });
}

const styles = StyleSheet.create({
  learn: { gap: 8, marginBottom: 20 },
  learnHint: { fontSize: 13, textAlign: 'center' },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  note: { flexDirection: 'row', gap: 8, padding: 14 },
  flagsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', padding: 6 },
  source: { fontSize: 12, paddingHorizontal: 16, paddingVertical: 8 },
});
