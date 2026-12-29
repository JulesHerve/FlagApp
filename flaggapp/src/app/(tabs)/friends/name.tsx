import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { NameWheel, useNameWheel } from '@/components/NameWheel';
import { Mono } from '@/components/Specimen';
import { Button, Caption } from '@/components/ui';
import { t } from '@/i18n';
import { haptics } from '@/lib/haptics';
import { LEAGUE_SUFFIXES, leagueName, NAME_ADJECTIVES, NAME_NOUNS, randomName, splitName } from '@/lib/social';
import { showMessage } from '@/services/dialogs';
import { createLeague, setDisplayName, takeSocialError, useSocial } from '@/services/social';
import { Fonts, usePalette } from '@/theme';

/**
 * Your display name, from the wheel (or, with ?league=1, a new league's name). There's no
 * free text in either, so nothing unkind reaches the leaderboard.
 */
export default function NameScreen() {
  const { league } = useLocalSearchParams<{ league?: string }>();
  return league === '1' ? <LeagueName /> : <DisplayName />;
}

/** Spin the wheel for a display name, as often as you like, and keep the one you want. */
function DisplayName() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const current = useSocial((s) => s.profile?.name);
  const wheel = useNameWheel(current);
  const [busy, setBusy] = useState(false);
  const { landed, spinning, spin } = wheel;
  const shown = landed ?? (spinning ? null : current);

  const save = async () => {
    if (!landed) return;
    setBusy(true);
    const saved = await setDisplayName(landed);
    setBusy(false);
    if (saved) router.back();
    else showMessage(t('Your name wasn’t saved'), takeSocialError());
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: t('Display name') }} />
      <View style={[styles.preview, { backgroundColor: palette.tintFill }]} accessibilityLiveRegion="polite">
        <Mono style={{ fontSize: 11, color: palette.onTint }}>{landed || !current ? t('You’ll appear as') : spinning ? t('Your new name') : t('You appear as')}</Mono>
        <Text style={[styles.name, { color: palette.onTint }]} adjustsFontSizeToFit numberOfLines={1}>{shown ?? (spinning ? '…' : t('Spin to find out'))}</Text>
      </View>
      <NameWheel wheel={wheel} size={Math.min(width - 56, 400)} />
      {landed ? (
        <>
          <Button title={t('Use this name')} onPress={() => void save()} busy={busy} />
          <Button title={t('Spin again')} icon="reset" kind="bordered" onPress={spin} disabled={busy} />
        </>
      ) : (
        <Button title={spinning ? t('Spinning…') : t('Spin the wheel')} onPress={spin} disabled={spinning} />
      )}
      <Caption style={{ textAlign: 'center' }}>{t('Every name on the wheel is approved, so everyone on the leaderboard plays nice.')}</Caption>
    </ScrollView>
  );
}

/** Build a league's name from the approved words. */
function LeagueName() {
  const palette = usePalette();
  const [[initialAdjective, initialNoun]] = useState(() => splitName(randomName())!);
  const [adjective, setAdjective] = useState<string>(initialAdjective);
  const [noun, setNoun] = useState<string>(initialNoun);
  const [suffix, setSuffix] = useState<string>('Club');
  const [busy, setBusy] = useState(false);
  const name = leagueName(adjective, noun, suffix);

  const shuffle = () => {
    const [a, n] = splitName(randomName())!;
    setAdjective(a);
    setNoun(n);
    setSuffix(LEAGUE_SUFFIXES[Math.floor(Math.random() * LEAGUE_SUFFIXES.length)]);
    haptics.select();
  };

  const save = async () => {
    setBusy(true);
    const created = await createLeague(name);
    setBusy(false);
    if (created) router.replace({ pathname: '/friends/league/[id]', params: { id: created.id } });
    else showMessage(t('Your league wasn’t saved'), takeSocialError());
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: t('New league') }} />
      <View style={[styles.preview, { backgroundColor: palette.tintFill }]}>
        <Mono style={{ fontSize: 11, color: palette.onTint }}>{t('Your league')}</Mono>
        <Text style={[styles.name, { color: palette.onTint }]} adjustsFontSizeToFit numberOfLines={2}>{name}</Text>
      </View>
      <Caption style={{ textAlign: 'center' }}>{t('Names are built from approved words. You’ll get a code to share once it’s made.')}</Caption>
      <Button title={t('Shuffle')} icon="reset" kind="bordered" onPress={shuffle} />

      <WordPicker title={t('First word')} words={NAME_ADJECTIVES} value={adjective} onChange={setAdjective} />
      <WordPicker title={t('Second word')} words={NAME_NOUNS} value={noun} onChange={setNoun} />
      <WordPicker title={t('Last word')} words={LEAGUE_SUFFIXES} value={suffix} onChange={setSuffix} />

      <Button title={t('Start the league')} onPress={() => void save()} busy={busy} />
    </ScrollView>
  );
}

function WordPicker({ title, words, value, onChange }: { title: string; words: readonly string[]; value: string; onChange: (word: string) => void }) {
  const palette = usePalette();
  return (
    <View style={{ gap: 8 }}>
      <Mono style={{ fontSize: 12 }}>{title}</Mono>
      <View style={styles.words} accessibilityRole="radiogroup" accessibilityLabel={title}>
        {words.map((word) => {
          const selected = word === value;
          return (
            <Pressable
              key={word}
              onPress={() => onChange(word)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.word, { backgroundColor: selected ? palette.ink : palette.card, borderColor: selected ? palette.ink : palette.separator }]}>
              <Text style={{ color: selected ? palette.onInk : palette.text, fontFamily: selected ? Fonts.bold : Fonts.medium, fontSize: 14 }}>{word}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  preview: { borderRadius: 20, padding: 20, alignItems: 'center', gap: 6 },
  name: { fontFamily: Fonts.display, fontSize: 32, lineHeight: 36, letterSpacing: -0.8, textAlign: 'center' },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  word: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1 },
});
