import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { KEYBOARD_BAR } from '@/components/KeyboardBar';
import { NameWheel, useNameWheel } from '@/components/NameWheel';
import { Mono } from '@/components/Specimen';
import { Button, Caption } from '@/components/ui';
import { t } from '@/i18n';
import { checkLeagueName, LEAGUE_NAME_MAX, tidyLeagueName } from '@/lib/social';
import { showMessage } from '@/services/dialogs';
import { createLeague, setDisplayName, takeSocialError, useSocial } from '@/services/social';
import { Fonts, usePalette } from '@/theme';

/**
 * Your display name, from the wheel, so nothing unkind reaches the leaderboard. With
 * ?league=1, a new league's name, which you type.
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

/** Type a name for a new league. Only the people who join it see it. */
function LeagueName() {
  const palette = usePalette();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const name = tidyLeagueName(text);
  const check = checkLeagueName(name);

  const save = async () => {
    if (check === 'length' || busy) return;
    if (check === 'rude') {
      showMessage(t('Pick another name'), t('That name has a word in it that isn’t allowed.'));
      return;
    }
    setBusy(true);
    const created = await createLeague(name);
    setBusy(false);
    if (created) router.replace({ pathname: '/friends/league/[id]', params: { id: created.id } });
    else showMessage(t('Your league wasn’t saved'), takeSocialError());
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('New league') }} />
      <TextInput
        inputAccessoryViewID={KEYBOARD_BAR}
        value={text}
        onChangeText={setText}
        placeholder={t('League name')}
        placeholderTextColor={palette.secondaryText}
        accessibilityLabel={t('League name')}
        maxLength={LEAGUE_NAME_MAX}
        autoFocus
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => void save()}
        style={[styles.input, { backgroundColor: palette.card, borderColor: palette.separator, color: palette.text }]}
      />
      <Button title={t('Start the league')} onPress={() => void save()} disabled={check === 'length'} busy={busy} />
      <Caption style={{ textAlign: 'center' }}>{t('Up to {max} characters. Only people who join can see it. You’ll get a code to share once it’s made.', { max: LEAGUE_NAME_MAX })}</Caption>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  preview: { borderRadius: 20, padding: 20, alignItems: 'center', gap: 6 },
  name: { fontFamily: Fonts.display, fontSize: 32, lineHeight: 36, letterSpacing: -0.8, textAlign: 'center' },
  input: { fontFamily: Fonts.semibold, fontSize: 20, borderRadius: 14, borderWidth: 1.5, padding: 16 },
});
