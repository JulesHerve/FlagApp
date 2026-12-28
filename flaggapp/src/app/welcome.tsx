import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLockup } from '@/components/Brand';
import { NichePicker } from '@/components/NichePicker';
import { PoleFlag } from '@/components/Specimen';
import { Button } from '@/components/ui';
import { t } from '@/i18n';
import { DEFAULT_NICHES } from '@/lib/niches';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** First launch: pick the kinds of flag you're into. Saving them opens the app. */
export default function WelcomeScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string[]>(DEFAULT_NICHES);
  const setNiches = useAppStore((s) => s.setNiches);

  return (
    <View style={{ flex: 1, backgroundColor: palette.background, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.top}>
          <BrandLockup size={26} />
          <Pressable onPress={() => setNiches(DEFAULT_NICHES)} accessibilityRole="button" hitSlop={10}>
            <Text style={{ fontFamily: Fonts.bold, color: palette.secondaryText, fontSize: 16 }}>{t('Skip')}</Text>
          </Pressable>
        </View>

        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <PoleFlag asset="Territories/FaroeIslands" width={70} height={92} style={{ marginTop: 34 }} />
          <PoleFlag asset="USStates/Ohio" width={110} height={126} />
          <PoleFlag asset="Territories/Aland" width={80} height={100} style={{ marginTop: 22 }} />
        </View>
        <View style={[styles.ground, { backgroundColor: palette.ink }]} />

        <Text style={[styles.headline, { color: palette.text }]} accessibilityRole="header">
          {t('Pick your|niche.')}{'\n'}<Text style={{ backgroundColor: palette.tintFill, color: palette.onTint }}> {t('niche.')} </Text>
        </Text>
        <Text style={[styles.body, { color: palette.secondaryText }]}>{t('Cities, islands, lost countries and more. We’ll skip the famous ones.')}</Text>
        <NichePicker selected={selected} onChange={setSelected} />
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={selected.length === 0 ? t('Pick at least one') : t.n('Hoist my feed · {n} niche', 'Hoist my feed · {n} niches', selected.length)}
          disabled={selected.length === 0}
          onPress={() => setNiches(selected)}
        />
        <Text style={[styles.note, { color: palette.secondaryText }]}>{t('Change your niches any time.')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  art: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start', marginTop: 24, height: 130 },
  ground: { height: 2, borderRadius: 1, marginBottom: 12 },
  headline: { fontFamily: Fonts.display, fontSize: 44, lineHeight: 50, letterSpacing: -1.4 },
  body: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, marginBottom: 6 },
  footer: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 8 },
  note: { fontFamily: Fonts.semibold, fontSize: 13, textAlign: 'center' },
});
