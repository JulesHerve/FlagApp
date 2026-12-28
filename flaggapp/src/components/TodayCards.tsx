import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { loadPack } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import { t } from '@/i18n';
import { AdaptiveDaily, recentDays, streakSummary } from '@/lib/daily';
import { levelForScore, NICHE_INFO } from '@/lib/niche';
import { GAME_MODE_INFO } from '@/lib/quiz';
import { dayNumber } from '@/lib/random';
import { useNow } from '@/state/hooks';
import { useLaunch } from '@/state/launch';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

import { Icon } from './Icon';
import { NicheBadge } from './NicheViews';
import { Button, SegmentedControl } from './ui';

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
    ? next ? t.n('Safe for today. {n} more day to a {next}-day streak.', 'Safe for today. {n} more days to a {next}-day streak.', next - streak.current, { next }) : t('Safe for today. Legendary.')
    : lit ? t('Play today to keep your streak alive.') : t('Play today to start a streak.');
  return (
    <View style={[styles.hero, compact && { paddingVertical: 4 }]}>
      <View style={styles.heroTop}>
        <View style={[styles.flame, { backgroundColor: lit ? palette.tintFill : palette.fill }]}>
          <Icon name="flame" size={compact ? 24 : 28} color={lit ? palette.onTint : palette.tertiaryText} />
        </View>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 6 }} accessible accessibilityLabel={t.n('{n}-day streak. Best {longest}.', '{n}-day streak. Best {longest}.', streak.current, { longest: streak.longest })}>
          <Text style={[styles.heroNumber, { color: palette.text, fontSize: compact ? 40 : 46, lineHeight: compact ? 44 : 50 }]}>{streak.current}</Text>
          <Text style={[styles.heroUnit, { color: palette.text }]}>{t.n('day streak', 'day streak', streak.current)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: Fonts.semibold, fontSize: 13, color: palette.secondaryText }}>{t('Best')}</Text>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 24, color: palette.text }}>{streak.longest}</Text>
        </View>
      </View>
      <View style={styles.weekRow} accessible accessibilityLabel={t('Practised on {count} of the last 7 days', { count: week.filter(Boolean).length })}>
        {week.map((practised, i) => {
          const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (week.length - 1 - i));
          const isToday = i === week.length - 1;
          return (
            <View key={i} style={{ alignItems: 'center', gap: 5, flex: 1 }}>
              <View
                style={[
                  styles.dayDot,
                  { backgroundColor: practised ? palette.tintFill : palette.fill },
                  isToday && !practised && { borderWidth: 2, borderColor: palette.tintFill, backgroundColor: 'transparent' },
                ]}>
                {practised && <Icon name="flame" size={13} color={palette.onTint} />}
              </View>
              <Text style={{ color: isToday ? palette.text : palette.secondaryText, fontSize: 12, fontFamily: isToday ? Fonts.bold : Fonts.medium }}>
                {isToday ? t('Today') : t('SMTWTFS|the week’s initials, from Sunday')[day.getDay()]}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={styles.inline}>
        <View style={[styles.statusDot, { backgroundColor: streak.practisedToday ? palette.tintFill : palette.fill }]}>
          <Icon name={streak.practisedToday ? 'checkmark' : 'flame'} size={10} color={streak.practisedToday ? palette.onTint : palette.secondaryText} />
        </View>
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.medium, fontSize: 14, flexShrink: 1 }}>{status}</Text>
      </View>
    </View>
  );
}

/** Today's challenge, Normal or Hard, first, then the streak it keeps alive. */
export function DailyChallengeCard() {
  const palette = usePalette();
  const now = useNow();
  const results = useAppStore((s) => s.results);
  const [hard, setHard] = useState(false);
  const today = dayNumber(now);
  const doneToday = (isHard: boolean) =>
    results.findLast((r) => r.isDaily && Boolean(r.isHard) === isHard && dayNumber(new Date(r.date)) === today);
  const done = doneToday(hard);
  const normalDepth = AdaptiveDaily.depth(results, now);
  const depth = hard ? AdaptiveDaily.hardDepth(normalDepth) : normalDepth;
  const level = levelForScore(depth);
  const mode = AdaptiveDaily.mode(now, hard);
  const info = NICHE_INFO[level];
  // Which packs today's flags come from, without loading them until you play.
  const packCount = useMemo(
    () => new Set(AdaptiveDaily.pick(flagDirectory.flags, depth, now).asked.map((f) => f.p)).size,
    [depth, today], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const start = () => {
    const round = AdaptiveDaily.build(flagDirectory.flags, depth, now, loadPack, hard);
    if (round.config.questionCount === 0) return;
    useLaunch.setState({ quiz: { pack: round.pack, config: round.config, regions: round.regions } });
    router.push('/quiz');
  };

  const label = (isHard: boolean) => `${isHard ? t('Hard') : t('Normal')}${doneToday(isHard) ? ' ✓' : ''}`;

  return (
    <View style={styles.card}>
      <View style={{ gap: 4 }}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text, flex: 1 }]}>{t('Daily challenge')}</Text>
          <NicheBadge level={level} compact />
        </View>
        <View style={styles.inline}>
          <Icon name={GAME_MODE_INFO[mode].icon} size={14} color={palette.secondaryText} />
          <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14 }}>{t('10 flags from {packCount} packs · {title}', { packCount, title: GAME_MODE_INFO[mode].title })}</Text>
        </View>
      </View>

      <SegmentedControl
        options={[{ value: 'normal', label: label(false) }, { value: 'hard', label: label(true) }]}
        value={hard ? 'hard' : 'normal'}
        onChange={(value) => setHard(value === 'hard')}
      />

      {done ? (
        <View style={[styles.done, { backgroundColor: palette.fill }]}>
          <Icon name="checkmarkCircle" size={18} color={palette.text} />
          <Text style={{ color: palette.text, fontFamily: Fonts.semibold, fontSize: 15, flexShrink: 1 }}>{hard
            ? t('Hard done: {correct} / {total}. Come back tomorrow!', { correct: done.correct, total: done.total })
            : t('Done: {correct} / {total}. Come back tomorrow!', { correct: done.correct, total: done.total })}</Text>
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          <Button title={hard ? t('Play today\'s Hard challenge') : t('Play today\'s challenge')} onPress={start} />
          <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 12, textAlign: 'center' }}>
            {hard
              ? t('{hardOffset} points deeper than your level, and every answer typed. Keeps your streak; doesn\'t change your level.', { hardOffset: AdaptiveDaily.hardOffset })
              : t('Your level: {title} · depth {depth}. Score well and tomorrow\'s goes deeper.', { title: info.title, depth })}
          </Text>
        </View>
      )}

      <View style={[styles.divider, { backgroundColor: palette.separator }]} />
      <StreakHero />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  divider: { height: StyleSheet.hairlineWidth },
  hero: { gap: 14, paddingVertical: 2 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flame: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  heroNumber: { fontFamily: Fonts.display, letterSpacing: -1.5 },
  heroUnit: { fontFamily: Fonts.bold, fontSize: 20, letterSpacing: -0.3 },
  statusDot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 14 },
  weekRow: { flexDirection: 'row' },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  dayDot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
