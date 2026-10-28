import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { catalogEntries, dailyFlags, loadPack, packLevel } from '@/data/catalog';
import { DailyChallenge, flagOfTheDay, recentDays, streakSummary } from '@/lib/daily';
import { levelForScore, NICHE_INFO } from '@/lib/niche';
import { GAME_MODE_INFO } from '@/lib/quiz';
import { dayNumber } from '@/lib/random';
import { useIsLevelUnlocked, useNow } from '@/state/hooks';
import { useLaunch } from '@/state/launch';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { Icon } from './Icon';
import { NicheBadge } from './NicheViews';
import { Button } from './ui';

/** Today's challenge, the current streak and the last week at a glance. */
export function DailyChallengeCard() {
  const palette = usePalette();
  const now = useNow();
  const results = useAppStore((s) => s.results);
  const dates = useMemo(() => results.map((r) => r.date), [results]);
  const streak = streakSummary(dates, now);
  const week = recentDays(dates, 7, now);
  const today = dayNumber(now);
  const done = results.findLast((r) => r.isDaily && dayNumber(new Date(r.date)) === today);
  const pack = loadPack(DailyChallenge.packID(now, catalogEntries));
  const level = pack ? packLevel(pack) : DailyChallenge.level(now);
  const levelUnlocked = useIsLevelUnlocked(level);
  const mode = pack ? DailyChallenge.config(now, pack, []).mode : DailyChallenge.mode(now);
  const info = NICHE_INFO[level];

  const start = () => {
    if (!pack) return;
    const regions = DailyChallenge.regions(pack, now);
    useLaunch.setState({ quiz: { pack, config: DailyChallenge.config(now, pack, regions), regions } });
    router.push('/quiz');
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.title, { color: palette.text }]}>Daily Challenge</Text>
          <View style={styles.inline}>
            <Icon name={GAME_MODE_INFO[mode].icon} size={14} color={palette.secondaryText} />
            <Text style={{ color: palette.secondaryText }}>10 flags · {GAME_MODE_INFO[mode].title}</Text>
          </View>
          {pack && (
            <View style={styles.inline}>
              <NicheBadge level={level} compact />
              <Text style={{ color: palette.secondaryText, fontSize: 12, flexShrink: 1 }} numberOfLines={1}>{pack.title}</Text>
            </View>
          )}
        </View>
        <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`${streak.current}-day streak`}>
          <Icon name="flame" size={26} color={streak.current > 0 ? '#F97316' : palette.tertiaryText} />
          <Text style={{ color: palette.text, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{streak.current}</Text>
        </View>
      </View>

      <View style={styles.inline} accessible accessibilityLabel={`Practised on ${week.filter(Boolean).length} of the last 7 days`}>
        {week.map((practised, i) => (
          <View
            key={i}
            style={[styles.weekDot, { backgroundColor: practised ? '#F97316' : palette.fill }, i === week.length - 1 && { borderWidth: 1, borderColor: palette.secondaryText }]}
          />
        ))}
        <Text style={{ color: palette.secondaryText, fontSize: 12, marginLeft: 4 }}>
          {streak.practisedToday ? 'Practised today' : 'Practise today to keep your streak'}
        </Text>
      </View>

      {done ? (
        <View style={styles.inline}>
          <Icon name="checkmarkCircle" size={18} color={palette.success} />
          <Text style={{ color: palette.success, fontWeight: '600' }}>Done: {done.correct} / {done.total}. Come back tomorrow!</Text>
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          <Button title="Play today's challenge" onPress={start} color={info.color} disabled={!pack} />
          {!levelUnlocked && (
            <Text style={{ color: palette.secondaryText, fontSize: 12 }}>Free today: a taste of the {info.title} level.</Text>
          )}
        </View>
      )}
    </View>
  );
}

/** The same flag every device shows today. */
export function FlagOfTheDayCard() {
  const palette = usePalette();
  const now = useNow();
  const flag = flagOfTheDay(now, dailyFlags);
  if (!flag) return null;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/region', params: { packId: flag.packID, regionId: flag.regionID } })}
      accessibilityRole="button"
      accessibilityLabel={`Flag of the Day: ${flag.name}`}
      style={({ pressed }) => [styles.flagRow, { opacity: pressed ? 0.6 : 1 }]}>
      <FlagImage flag={{ asset: flag.asset }} width={72} height={48} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: palette.secondaryText, fontSize: 12, fontWeight: '600' }}>Flag of the Day</Text>
        <Text style={{ color: palette.text, fontSize: 17, fontWeight: '600' }}>{flag.name}</Text>
        <View style={styles.inline}>
          {flag.niche != null && <NicheBadge level={levelForScore(flag.niche)} compact />}
          <Text style={{ color: palette.secondaryText, fontSize: 12 }}>{flag.packTitle}</Text>
        </View>
      </View>
      <Icon name="chevronRight" size={14} color={palette.tertiaryText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  title: { fontSize: 20, fontWeight: '700' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  weekDot: { width: 10, height: 10, borderRadius: 5 },
  flagRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
});
