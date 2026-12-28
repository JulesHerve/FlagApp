import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { packTitle } from '@/data/catalog';
import { language, t } from '@/i18n';
import { ACHIEVEMENTS, groupOf } from '@/lib/achievements';
import { weekEndsIn } from '@/lib/social';
import { Mastery, MASTERY_COLORS } from '@/lib/srs';
import { useAuth } from '@/services/auth';
import { fetchLeaderboard, myWeeklyScore, useSocial, type Leaderboard, type LeaderboardRow, type Passport } from '@/services/social';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

import { ColourTile } from './ColourField';
import { FlagImage } from './FlagImage';
import { Icon } from './Icon';
import { Pennant } from './Pennant';
import { Mono } from './Specimen';
import { Button, Caption } from './ui';

/** "Resets in 3 days", for the weekly board. */
export function resetsIn(now = new Date()): string {
  const { days, hours } = weekEndsIn(now);
  if (days >= 1) return t.n('Resets in {n} day', 'Resets in {n} days', days);
  return t.n('Resets in {n} hour', 'Resets in {n} hours', Math.max(1, hours));
}

/**
 * This week's board, fetched when the screen comes into view and again when you learn
 * another flag. `among` is "everyone", or the players to rank (friends, a league).
 */
export function useLeaderboard(among: 'everyone' | string[], size = 10) {
  const uid = useSocial((s) => s.uid);
  const name = useSocial((s) => s.profile?.name);
  const reviews = useAppStore((s) => s.reviews);
  const [board, setBoard] = useState<Leaderboard | null>(null);
  const [loading, setLoading] = useState(false);
  const key = among === 'everyone' ? 'everyone' : [...among].sort().join(',');
  const score = uid ? myWeeklyScore() : 0;

  const load = useCallback(() => {
    if (!uid) return;
    let live = true;
    setLoading(true);
    void fetchLeaderboard(among === 'everyone' ? 'everyone' : key.split(',').filter(Boolean), size).then((result) => {
      if (!live) return;
      setBoard(result);
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [uid, key, size, name, score]); // eslint-disable-line react-hooks/exhaustive-deps

  useFocusEffect(load);
  void reviews; // Subscribed so the board refetches when you learn a flag.
  return { board: uid ? board : null, loading, reload: load };
}

/** Rows of a board: rank, name, flags learned. You're highlighted, and shown below a gap if you're further down. */
export function LeaderboardList({ board, loading, emptyText }: { board: Leaderboard | null; loading: boolean; emptyText?: string }) {
  const palette = usePalette();
  const uid = useSocial((s) => s.uid);
  if (!board) {
    return loading ? <ActivityIndicator style={{ paddingVertical: 20 }} color={palette.secondaryText} /> : null;
  }
  if (board.top.length === 0) {
    return <Caption style={{ paddingVertical: 12 }}>{emptyText ?? t('Nobody has learned a flag yet this week. Be the first!')}</Caption>;
  }
  const row = (entry: LeaderboardRow) => {
    const isMe = entry.uid === uid;
    const medal = entry.rank <= 3 && entry.score > 0;
    return (
      <View
        key={entry.uid}
        style={[styles.boardRow, isMe && { backgroundColor: palette.tintFill }]}
        accessible
        accessibilityLabel={t.n('{rank}, {name}, {n} flag', '{rank}, {name}, {n} flags', entry.score, { rank: ordinal(entry.rank), name: isMe ? t('you') : entry.name })}>
        <View style={[styles.rank, medal && !isMe && { backgroundColor: palette.ink }]}>
          <Text style={[styles.rankText, { color: isMe ? palette.onTint : medal ? palette.onInk : palette.secondaryText }]}>{entry.rank}</Text>
        </View>
        <Text style={[styles.boardName, { color: isMe ? palette.onTint : palette.text }]} numberOfLines={1}>
          {entry.name}{isMe ? ` (${t('you')})` : ''}
        </Text>
        <Text style={[styles.boardScore, { color: isMe ? palette.onTint : palette.text }]}>{entry.score}</Text>
      </View>
    );
  };
  return (
    <View style={{ gap: 2 }}>
      {board.top.map(row)}
      {board.me && (
        <>
          <Text style={[styles.gap, { color: palette.tertiaryText }]}>⋯</Text>
          {row(board.me)}
        </>
      )}
    </View>
  );
}

function ordinal(n: number): string {
  if (language() !== 'en') return language() === 'de' ? `${n}.` : language() === 'fr' ? (n === 1 ? '1er' : `${n}e`) : `${n}.º`;
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0]}`;
}

/** Today: this week's board, above "From your niches". */
export function LeaderboardCard() {
  const palette = usePalette();
  const { isConfigured, account } = useAuth();
  const name = useSocial((s) => s.profile?.name);
  const { board, loading } = useLeaderboard('everyone', 5);
  if (!isConfigured) return null;

  const header = (
    <View style={styles.cardHeader}>
      <Icon name="trophy" size={20} color={palette.text} />
      <Text style={[styles.cardTitle, { color: palette.text }]}>{t('This week’s leaderboard')}</Text>
      {account && name && (
        <Pressable onPress={() => router.navigate('/friends')} accessibilityRole="button" hitSlop={10}>
          <Text style={{ fontFamily: Fonts.bold, color: palette.link, fontSize: 14, textDecorationLine: 'underline' }}>{t('See all')}</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}>
      {header}
      {!account ? (
        <>
          <Caption>{t('Sign in to see how many flags everyone learned this week, and to play with friends.')}</Caption>
          <Button title={t('Sign in')} kind="bordered" size="small" onPress={() => router.push('/you/account')} />
        </>
      ) : !name ? (
        <>
          <Caption>{t('Spin the wheel for a display name to join the weekly leaderboard.')}</Caption>
          <Button title={t('Get a name')} kind="bordered" size="small" onPress={() => router.navigate('/friends/name')} />
        </>
      ) : (
        <>
          <Mono style={{ fontSize: 12 }}>{`${t('Flags learned')} · ${resetsIn()}`}</Mono>
          <LeaderboardList board={board} loading={loading} />
        </>
      )}
    </View>
  );
}

/** "Crimson Pennant" → "CP". */
export function initials(name: string | null): string {
  if (!name) return '?';
  return name.split(' ').map((word) => word[0]).join('').slice(0, 2);
}

/** A round badge with someone's initials. */
export function Avatar({ name, size = 30 }: { name: string | null; size?: number }) {
  const palette = usePalette();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette.ink }]}>
      <Text style={{ color: palette.onInk, fontFamily: Fonts.bold, fontSize: size * 0.4 }}>{initials(name)}</Text>
    </View>
  );
}

const MASTERY_ROWS: { key: keyof Passport['mastery']; title: string; mastery: Mastery }[] = [
  { key: 'mastered', get title() { return t('Mastered'); }, mastery: Mastery.Mastered },
  { key: 'familiar', get title() { return t('Familiar'); }, mastery: Mastery.Familiar },
  { key: 'learning', get title() { return t('Learning|a flag'); }, mastery: Mastery.Learning },
];

/** The friends-only profile: streak, favourite region, mastery, rarest badges and the flag passport. */
export function PassportView({ passport }: { passport: Passport }) {
  const palette = usePalette();
  const badges = passport.badges.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter((a) => a != null);
  return (
    <View style={{ gap: 18 }}>
      <View style={styles.statsRow}>
        <Stat label={t('Day streak')} value={passport.streak} icon="flame" />
        <Stat label={t('Best streak')} value={passport.longestStreak} icon="crown" />
        <Stat label={t('This week')} value={passport.weekly} icon="trophy" />
      </View>

      {passport.favouriteRegion && (
        <View style={{ gap: 8 }}>
          <Mono style={{ fontSize: 13 }}>{t('Favourite region')}</Mono>
          <View style={[styles.favourite, { backgroundColor: palette.card, borderColor: palette.separator }]}>
            {passport.favouriteRegion.asset ? (
              <ColourTile flag={{ asset: passport.favouriteRegion.asset }} width={74} height={54} radius={10} />
            ) : (
              <Icon name="map" size={28} color={palette.text} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.favouriteTitle, { color: palette.text }]} numberOfLines={2}>{packTitle(passport.favouriteRegion.title)}</Text>
              <Caption>{t.n('{n} flag known', '{n} flags known', passport.favouriteRegion.known)}</Caption>
            </View>
          </View>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Mono style={{ fontSize: 13 }}>{t('Mastery')}</Mono>
        <View style={styles.statsRow}>
          {MASTERY_ROWS.map((row) => (
            <View key={row.key} style={[styles.stat, { backgroundColor: palette.card, borderColor: palette.separator }]} accessible accessibilityLabel={`${row.title}: ${passport.mastery[row.key]}`}>
              <View style={[styles.masteryDot, { backgroundColor: MASTERY_COLORS[row.mastery], borderColor: palette.separator }]} />
              <Text style={[styles.statValue, { color: palette.text }]}>{passport.mastery[row.key]}</Text>
              <Text style={[styles.statLabel, { color: palette.secondaryText }]}>{row.title}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Mono style={{ fontSize: 13 }}>{t('Rarest badges')}</Mono>
        {badges.length === 0 ? (
          <Caption>{t('No badges yet.')}</Caption>
        ) : (
          <View style={styles.badges}>
            {badges.map((badge) => {
              const group = groupOf(badge.id);
              return (
                <View key={badge.id} style={styles.badge} accessible accessibilityLabel={`${badge.title}: ${badge.detail}`}>
                  <Pennant icon={badge.icon} color={group.color} tint={group.tint} earned progress={1} width={54} />
                  <Text style={[styles.badgeTitle, { color: palette.text }]} numberOfLines={2}>{badge.title}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={{ gap: 8 }}>
        <Mono style={{ fontSize: 13 }}>{t.n('Flag passport · {n} stamp', 'Flag passport · {n} stamps', passport.stamps.length)}</Mono>
        {passport.stamps.length === 0 ? (
          <Caption>{t('A pack earns a stamp once five of its flags are known.')}</Caption>
        ) : (
          <View style={[styles.passport, { backgroundColor: palette.card, borderColor: palette.separator }]}>
            {passport.stamps.map((stamp, i) => (
              <View
                key={stamp.packID}
                style={[styles.stamp, { borderColor: palette.ink, transform: [{ rotate: `${((i * 37) % 11) - 5}deg` }] }]}
                accessible
                accessibilityLabel={`${packTitle(stamp.title)}, ${t.n('{n} flag known', '{n} flags known', stamp.known)}`}>
                {stamp.asset ? <FlagImage flag={{ asset: stamp.asset }} width={34} height={23} cornerRadius={2} shadow="none" /> : <Icon name="flag" size={20} color={palette.text} />}
                <Text style={[styles.stampTitle, { color: palette.text }]} numberOfLines={2}>{packTitle(stamp.title)}</Text>
                <Text style={[styles.stampCount, { color: palette.secondaryText }]}>{stamp.known}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.stat, { backgroundColor: palette.card, borderColor: palette.separator }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Icon name={icon} size={18} color={palette.text} />
      <Text style={[styles.statValue, { color: palette.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: palette.secondaryText }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontFamily: Fonts.bold, fontSize: 20, letterSpacing: -0.3 },
  boardRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10 },
  rank: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: Fonts.bold, fontSize: 14, fontVariant: ['tabular-nums'] },
  boardName: { flex: 1, fontFamily: Fonts.semibold, fontSize: 16 },
  boardScore: { fontFamily: Fonts.bold, fontSize: 16, fontVariant: ['tabular-nums'] },
  gap: { textAlign: 'center', fontSize: 16, lineHeight: 16 },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 12, borderRadius: 14, borderWidth: 1 },
  statValue: { fontFamily: Fonts.bold, fontSize: 24, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: Fonts.semibold, fontSize: 12 },
  masteryDot: { width: 14, height: 14, borderRadius: 7, borderWidth: StyleSheet.hairlineWidth },
  favourite: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 16, borderWidth: 1 },
  favouriteTitle: { fontFamily: Fonts.bold, fontSize: 18, letterSpacing: -0.3 },
  badges: { flexDirection: 'row', gap: 18, justifyContent: 'center' },
  badge: { width: 86, alignItems: 'center', gap: 6 },
  badgeTitle: { fontFamily: Fonts.semibold, fontSize: 12, textAlign: 'center' },
  passport: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 14, borderRadius: 16, borderWidth: 1, justifyContent: 'center' },
  stamp: {
    width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: 2, padding: 6,
  },
  stampTitle: { fontFamily: Fonts.semibold, fontSize: 9.5, textAlign: 'center', lineHeight: 11 },
  stampCount: { fontFamily: Fonts.bold, fontSize: 9, fontVariant: ['tabular-nums'] },
});
