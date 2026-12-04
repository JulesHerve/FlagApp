import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Mono } from '@/components/Specimen';
import { Button, Caption } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { LEAGUE_SUFFIXES, leagueName, makeName, NAME_ADJECTIVES, NAME_NOUNS, randomName, splitName } from '@/lib/social';
import { createLeague, setDisplayName, useSocial } from '@/services/social';
import { Fonts, usePalette } from '@/theme';

/**
 * Pick a display name (or, with ?league=1, a league's name) from the approved words: an
 * adjective and a flag word. No free text, so nothing unkind reaches the leaderboard.
 */
export default function NameScreen() {
  const palette = usePalette();
  const { league } = useLocalSearchParams<{ league?: string }>();
  const forLeague = league === '1';
  const current = useSocial((s) => s.profile?.name);
  const [initialAdjective, initialNoun] = splitName((!forLeague && current) || randomName()) ?? ['Bold', 'Pennant'];
  const [adjective, setAdjective] = useState<string>(initialAdjective);
  const [noun, setNoun] = useState<string>(initialNoun);
  const [suffix, setSuffix] = useState<string>('Club');
  const [busy, setBusy] = useState(false);
  const name = forLeague ? leagueName(adjective, noun, suffix) : makeName(adjective, noun);

  const shuffle = () => {
    const [a, n] = splitName(randomName())!;
    setAdjective(a);
    setNoun(n);
    if (forLeague) setSuffix(LEAGUE_SUFFIXES[Math.floor(Math.random() * LEAGUE_SUFFIXES.length)]);
    haptics.select();
  };

  const save = async () => {
    setBusy(true);
    if (forLeague) {
      const created = await createLeague(name);
      setBusy(false);
      if (created) router.replace({ pathname: '/friends/league/[id]', params: { id: created.id } });
    } else {
      const saved = await setDisplayName(name);
      setBusy(false);
      if (saved) router.back();
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: forLeague ? 'New league' : 'Display name' }} />
      <View style={[styles.preview, { backgroundColor: palette.tintFill }]}>
        <Mono style={{ fontSize: 11, color: palette.onTint }}>{forLeague ? 'Your league' : 'You’ll appear as'}</Mono>
        <Text style={[styles.name, { color: palette.onTint }]} adjustsFontSizeToFit numberOfLines={2}>{name}</Text>
      </View>
      <Caption style={{ textAlign: 'center' }}>
        {forLeague
          ? 'Names are built from approved words. You’ll get a code to share once it’s made.'
          : 'Names are built from approved words, so everyone on the leaderboard plays nice.'}
      </Caption>
      <Button title="Shuffle" icon="reset" kind="bordered" onPress={shuffle} />

      <WordPicker title="First word" words={NAME_ADJECTIVES} value={adjective} onChange={setAdjective} />
      <WordPicker title="Second word" words={NAME_NOUNS} value={noun} onChange={setNoun} />
      {forLeague && <WordPicker title="Last word" words={LEAGUE_SUFFIXES} value={suffix} onChange={setSuffix} />}

      <Button title={forLeague ? 'Start the league' : 'Save name'} onPress={() => void save()} busy={busy} disabled={!forLeague && name === current} />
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
