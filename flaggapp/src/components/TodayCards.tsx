import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { loadPack } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import { AdaptiveDaily, recentDays, streakSummary } from '@/lib/daily';
import { levelForScore, NICHE_INFO } from '@/lib/niche';
import { GAME_MODE_INFO } from '@/lib/quiz';
import { dayNumber } from '@/lib/random';
import { useNow } from '@/state/hooks';
import { useLaunch } from '@/state/launch';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures, usePalette } from '@/theme';

import { Icon } from './Icon';
import { NicheBadge } from './NicheViews';
import { Button } from './ui';

/** Streak goals, for "4 more days to a 7-day streak". */
const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365, 500, 1000];

/** The current streak, front and centre: today's status, your best, and the last 7 days. */
export function StreakHero({ compact = false }: { compact?: boolean }) {
  const palette = usePalette();
  const now = useNow();
  const results = useAppStore((s) => s.results);
  const dates = useMemo(() => results.map((r) => r.date), [results]);
  const streak = streakSummary(dates, now);
  const week = recentDays(dates, 7, now);
  const lit = streak.current > 0;
  const next = STREAK_MILESTONES.find((m) => m > streak.current);
  const status = streak.practisedToday
    ? next ? `Safe for today. ${next - streak.current} more day${next - streak.current === 1 ? '' : 's'} to a ${next}-day streak.` : 'Safe for today. Legendary.'
    : lit ? 'Play today to keep your streak alive.' : 'Play today to start a streak.';
  return (
    <View style={[styles.hero, compact && { paddingVertical: 14 }]}>
      <View style={styles.heroTop}>
        <View style={[styles.flame, { backgroundColor: lit ? `${Tinctures.gules}1F` : palette.fill }]}>
          <Icon name="flame" size={compact ? 28 : 34} color={lit ? Tinctures.gules : palette.tertiaryText} />
        </View>
        <View style={{ flex: 1 }} accessible accessibilityLabel={`${streak.current}-day streak. Best ${streak.longest}.`}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text style={[styles.heroNumber, { color: palette.text, fontSize: compact ? 40 : 52 }]}>{streak.current}</Text>
            <Text style={[styles.heroUnit, { color: palette.text }]}>day streak</Text>
          </View>
          <Text style={{ color: streak.practisedToday ? palette.success : lit ? Tinctures.gules : palette.secondaryText, fontFamily: Fonts.semibold, fontSize: 13 }}>
            {status}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: Fonts.mono, fontSize: 10, letterSpacing: 1, color: palette.secondaryText }}>BEST</Text>
          <Text style={{ fontFamily: Fonts.display, fontSize: 22, color: palette.text }}>{streak.longest}</Text>
        </View>
      </View>
      <View style={styles.weekRow} accessible accessibilityLabel={`Practised on ${week.filter(Boolean).length} of the last 7 days`}>
        {week.map((practised, i) => {
          const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (week.length - 1 - i));
          const isToday = i === week.length - 1;
          return (
            <View key={i} style={{ alignItems: 'center', gap: 5, flex: 1 }}>
              <View
                style={[
                  styles.dayDot,
                  { backgroundColor: practised ? Tinctures.gules : palette.fill },
                  isToday && !practised && { borderWidth: 2, borderColor: Tinctures.gules, backgroundColor: 'transparent' },
                ]}>
                {practised && <Icon name="flame" size={13} color="#FFFFFF" />}
              </View>
              <Text style={{ color: isToday ? palette.text : palette.secondaryText, fontSize: 11, fontFamily: isToday ? Fonts.semibold : Fonts.body }}>
                {isToday ? 'Today' : 'SMTWTFS'[day.getDay()]}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Today's challenge, with the streak it keeps alive. */
export function DailyChallengeCard() {
  const palette = usePalette();
  const now = useNow();
  const results = useAppStore((s) => s.results);
  const today = dayNumber(now);
  const done = results.findLast((r) => r.isDaily && dayNumber(new Date(r.date)) === today);
  const depth = AdaptiveDaily.depth(results, now);
  const level = levelForScore(depth);
  const mode = AdaptiveDaily.mode(now);
  const info = NICHE_INFO[level];
  // Which packs today's flags come from, without loading them until you play.
  const packCount = useMemo(
    () => new Set(AdaptiveDaily.pick(flagDirectory.flags, depth, now).asked.map((f) => f.p)).size,
    [depth, today], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const start = () => {
    const round = AdaptiveDaily.build(flagDirectory.flags, depth, now, loadPack);
    if (round.config.questionCount === 0) return;
    useLaunch.setState({ quiz: { pack: round.pack, config: round.config, regions: round.regions } });
    router.push('/quiz');
  };

  return (
    <View style={styles.card}>
      <StreakHero />
      <View style={[styles.divider, { backgroundColor: palette.separator }]} />
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.title, { color: palette.text }]}>Daily challenge</Text>
          <View style={styles.inline}>
            <Icon name={GAME_MODE_INFO[mode].icon} size={14} color={palette.secondaryText} />
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body }}>10 flags from {packCount} packs · {GAME_MODE_INFO[mode].title}</Text>
          </View>
          <View style={styles.inline}>
            <NicheBadge level={level} compact />
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 12, flexShrink: 1 }} numberOfLines={1}>
              Your level · depth {depth}
            </Text>
          </View>
        </View>
      </View>

      {done ? (
        <View style={styles.inline}>
          <Icon name="checkmarkCircle" size={18} color={palette.success} />
          <Text style={{ color: palette.success, fontFamily: Fonts.semibold }}>Done: {done.correct} / {done.total}. Come back tomorrow!</Text>
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          <Button title="Play today's challenge" onPress={start} color={palette.ink} />
          <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 12 }}>
            Picked at your level ({info.title}). Score well and tomorrow&apos;s goes deeper.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  divider: { height: StyleSheet.hairlineWidth },
  hero: { gap: 14, paddingVertical: 4 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flame: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  heroNumber: { fontFamily: Fonts.display, letterSpacing: -1.5 },
  heroUnit: { fontFamily: Fonts.displayBold, fontSize: 17 },
  weekRow: { flexDirection: 'row' },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  title: { fontFamily: Fonts.displayBold, fontSize: 20 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  dayDot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
