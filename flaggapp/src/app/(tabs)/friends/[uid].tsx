import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, PassportView } from '@/components/Social';
import { Mono } from '@/components/Specimen';
import { Button, Caption, SegmentedControl } from '@/components/ui';
import { t } from '@/i18n';
import { GAME_MODE_INFO, type GameMode } from '@/lib/quiz';
import { confirmAction } from '@/services/dialogs';
import { challenge, DUEL_MODES, fetchPassport, makePassport, nameOf, removeFriend, useSocial, type Passport } from '@/services/social';
import { Fonts, usePalette } from '@/theme';

/** A friend's profile (or yours, as friends see it), with a duel challenge. */
export default function ProfileScreen() {
  const palette = usePalette();
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const me = useSocial((s) => s.uid);
  const isMe = uid === me;
  const friendship = useSocial((s) => s.friendships.find((f) => f.friend === uid && f.accepted));
  const name = useSocial((s) => (isMe ? s.profile?.name : s.names[uid])) ?? null;
  const [passport, setPassport] = useState<Passport | null | undefined>(() => (isMe ? makePassport() : undefined));
  const [mode, setMode] = useState<GameMode>('flagToName');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isMe) return;
    let live = true;
    void fetchPassport(uid).then((result) => live && setPassport(result));
    return () => {
      live = false;
    };
  }, [uid, isMe]);

  const duel = async () => {
    setBusy(true);
    const started = await challenge(uid, mode);
    setBusy(false);
    if (started) router.push('/quiz');
  };

  const unfriend = async () => {
    if (!friendship) return;
    if (await confirmAction(t('Remove friend?'), t('{name} won’t see your profile any more, and your duels end.', { name: nameOf(uid) }), t('Remove'))) {
      await removeFriend(friendship.id);
      router.back();
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: isMe ? t('Your profile') : '' }} />
      <View style={styles.header}>
        <Avatar name={name} size={72} />
        <Text style={[styles.name, { color: palette.text }]}>{name ?? 'Flag Hunter'}</Text>
        <Mono style={{ fontSize: 12 }}>{isMe ? t('Only your friends can see this') : t('Friend')}</Mono>
      </View>

      {!isMe && friendship && (
        <View style={[styles.duel, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          <Text style={[styles.duelTitle, { color: palette.text }]}>{t('Challenge to a duel')}</Text>
          <Caption>{t('Ten flags, the same for both of you: countries, islands, micronations and pirates. Most right wins; the faster round breaks a tie.')}</Caption>
          <SegmentedControl
            options={DUEL_MODES.map((value) => ({ value, label: GAME_MODE_INFO[value].title }))}
            value={mode}
            onChange={setMode}
          />
          <Button title={t('Start the duel')} icon="bolt" onPress={() => void duel()} busy={busy} />
        </View>
      )}

      {passport === undefined ? (
        <ActivityIndicator color={palette.secondaryText} style={{ paddingVertical: 30 }} />
      ) : passport === null ? (
        <Caption style={{ textAlign: 'center' }}>{name
              ? t('{name} hasn’t shared a profile yet. It appears after a game with Friends open.', { name })
              : t('No profile shared yet. It appears after a game with Friends open.')}</Caption>
      ) : (
        <PassportView passport={passport} />
      )}

      {!isMe && friendship && <Button title={t('Remove friend')} kind="plain" color={palette.danger} onPress={() => void unfriend()} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 20 },
  header: { alignItems: 'center', gap: 8 },
  name: { fontFamily: Fonts.display, fontSize: 30, letterSpacing: -0.8, textAlign: 'center' },
  duel: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  duelTitle: { fontFamily: Fonts.bold, fontSize: 20, letterSpacing: -0.3 },
});
