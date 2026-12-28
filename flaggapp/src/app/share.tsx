import * as Sharing from 'expo-sharing';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { NicheBadge } from '@/components/NicheViews';
import { PackMap } from '@/components/PackMap';
import { Button, Caption, EmptyState, Screen } from '@/components/ui';
import { CloseButton } from '@/components/SheetButtons';
import { loadPack, packLevel } from '@/data/catalog';
import { t } from '@/i18n';
import { Mastery, MASTERY_COLORS, MASTERY_LEVELS, MASTERY_TITLES } from '@/lib/srs';
import { usePackMastery } from '@/state/hooks';
import { Fonts } from '@/theme';

/** The pack's mastery map as an image to share. */
export default function ShareScreen() {
  const { packId } = useLocalSearchParams<{ packId: string }>();
  const pack = loadPack(packId);
  const mastery = usePackMastery(packId);
  const card = useRef<ComponentRef<typeof View>>(null);
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void Sharing.isAvailableAsync().then(setCanShare);
  }, []);

  if (!pack) return <EmptyState icon="info" title={t('Pack unavailable')} message={t('This pack couldn\'t be loaded.')} />;

  const counts = Object.fromEntries(MASTERY_LEVELS.map((level) => [level, 0])) as Record<Mastery, number>;
  for (const region of pack.regions) counts[mastery[region.id] ?? Mastery.New] += 1;
  const known = counts[Mastery.Familiar] + counts[Mastery.Mastered];

  const share = async () => {
    if (!card.current) return;
    setBusy(true);
    try {
      // The view-shot types predate React Native's element refs; the ref is a host view.
      const uri = await captureRef(card as never, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('My {title} map', { title: pack.title }) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t('Share') }} />
      <CloseButton />
      <View ref={card} collapsable={false} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{pack.title}</Text>
            <Text style={styles.cardSubtitle}>{t('{known} of {count} flags learned', { known, count: pack.regions.length })}</Text>
          </View>
          <NicheBadge level={packLevel(pack)} />
        </View>
        <PackMap
          pack={pack}
          interactive={false}
          style={{ height: 300 }}
          fill={(region) => MASTERY_COLORS[mastery[region.id] ?? Mastery.New]}
        />
        <View style={styles.legend}>
          {MASTERY_LEVELS.map((level) => (
            <View key={level} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: MASTERY_COLORS[level] }]} />
              <Text style={styles.legendText}>{counts[level]} {MASTERY_TITLES[level]}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.brand}>{t('Flag Hunter · How deep can you go?')}</Text>
      </View>
      {canShare ? (
        <Button title={t('Share')} icon="share" busy={busy} onPress={() => void share()} style={{ marginTop: 16 }} />
      ) : (
        <Caption style={{ marginTop: 16, textAlign: 'center' }}>{t('Sharing isn’t available here. Take a screenshot instead.')}</Caption>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  cardTitle: { fontSize: 22, fontFamily: Fonts.display, color: '#111' },
  cardSubtitle: { fontSize: 14, color: '#555' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 3 },
  legendText: { fontSize: 13, color: '#333' },
  brand: { fontSize: 12, color: '#888', textAlign: 'right', paddingHorizontal: 16, paddingBottom: 12 },
});
