import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { LeaderboardList, resetsIn, useLeaderboard } from '@/components/Social';
import { Mono } from '@/components/Specimen';
import { Button, Caption, EmptyState } from '@/components/ui';
import { t } from '@/i18n';
import { confirmAction } from '@/services/dialogs';
import { LEAGUE_LIMIT, leaveLeague, useSocial } from '@/services/social';
import { Fonts, usePalette } from '@/theme';

/** A private league: its weekly board, its code to invite people, and a way out. */
export default function LeagueScreen() {
  const palette = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const league = useSocial((s) => s.leagues.find((l) => l.id === id));
  const uid = useSocial((s) => s.uid);
  const { board, loading } = useLeaderboard(league?.members ?? [], LEAGUE_LIMIT);

  if (!league) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background, padding: 16 }}>
        <EmptyState icon="trophy" title={t('League not found')} message={t('It may have been closed, or you’ve left it.')} />
      </View>
    );
  }

  const isOwner = league.owner === uid;
  const invite = () => void Share.share({ message: t('Join my Flag Hunter league “{name}”! In Friends, enter the code {code}.', { name: league.name, code: league.code }) });
  const leave = async () => {
    const closes = isOwner || league.members.length <= 1;
    const ok = await confirmAction(
      closes ? t('Close the league?') : t('Leave the league?'),
      closes ? t('As its founder, leaving closes the league for everyone.') : t('You can join again with its code.'),
      closes ? t('Close') : t('Leave'),
    );
    if (!ok) return;
    await leaveLeague(league);
    router.back();
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.page} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: '' }} />
      <View style={{ gap: 4 }}>
        <Mono style={{ fontSize: 12 }}>{t('Private league · {count}/{limit} players', { count: league.members.length, limit: LEAGUE_LIMIT })}</Mono>
        <Text style={[styles.title, { color: palette.text }]}>{league.name}</Text>
      </View>

      <View style={[styles.codeCard, { backgroundColor: palette.tintFill }]}>
        <View style={{ flex: 1 }}>
          <Mono style={{ fontSize: 11, color: palette.onTint }}>{t('League code')}</Mono>
          <Text style={[styles.code, { color: palette.onTint }]} selectable>{league.code}</Text>
        </View>
        <Button title={t('Invite')} icon="share" kind="bordered" size="small" onPress={invite} />
      </View>

      <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}>
        <View style={styles.boardHeader}>
          <Text style={[styles.heading, { color: palette.text }]}>{t('This week')}</Text>
          <Mono style={{ fontSize: 11 }}>{resetsIn()}</Mono>
        </View>
        <LeaderboardList board={board} loading={loading} />
      </View>
      <Caption>{t('Flags learned this week: a flag counts once you get it right twice in a row.')}</Caption>

      <Button title={isOwner ? t('Close the league') : t('Leave the league')} kind="plain" color={palette.danger} onPress={() => void leave()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  title: { fontFamily: Fonts.display, fontSize: 32, letterSpacing: -0.8 },
  codeCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18 },
  code: { fontFamily: Fonts.bold, fontSize: 28, letterSpacing: 3 },
  card: { borderRadius: 18, borderWidth: 1, padding: 12, gap: 10 },
  boardHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4 },
  heading: { fontFamily: Fonts.bold, fontSize: 20, letterSpacing: -0.3 },
});
