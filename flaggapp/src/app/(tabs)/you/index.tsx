import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { NicheMeter, NicheSummary } from '@/components/NicheViews';
import { ProgressBar, Row, Screen, Section, Separator, StatTile, ValueRow } from '@/components/ui';
import { catalog, catalogEntry, findRegion, nicheIndex, packSizes, parseRegionKey } from '@/data/catalog';
import { lockerStats } from '@/data/locker';
import { achievementProgress, ACHIEVEMENTS, computeStats, type Achievement, type AchievementStats } from '@/lib/achievements';
import { recentDays, streakSummary } from '@/lib/daily';
import { makeNicheProfile, NICHE_INFO, NICHE_LEVELS, nextGoal, profileTitle, reachedLevel, formatCount } from '@/lib/niche';
import { nicheSummary } from '@/lib/niches';
import { GAME_MODE_INFO } from '@/lib/quiz';
import { STUDY_MODE, type QuizResult } from '@/lib/records';
import { Mastery, masteryOf } from '@/lib/srs';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** You: your depth, streaks, stats, achievements and recent activity, and links to favourites and settings. */
export default function YouScreen() {
  const palette = usePalette();
  const now = useNow();
  const reviews = useAppStore((s) => s.reviews);
  const results = useAppStore((s) => s.results);
  const favourites = useAppStore((s) => s.favourites);
  const unlocks = useAppStore((s) => s.achievements);
  const catches = useAppStore((s) => s.catches);
  const niches = useAppStore((s) => s.niches) ?? [];

  const dates = useMemo(() => results.map((r) => r.date), [results]);
  const streak = streakSummary(dates, now);
  const week = recentDays(dates, 7, now);
  const records = useMemo(() => Object.values(reviews), [reviews]);
  const stats = useMemo(
    () => computeStats({
      reviews: records, results, favourites: Object.keys(favourites).length, packSizes, niche: nicheIndex,
      locker: lockerStats(catches), now,
    }),
    [records, results, favourites, catches, now],
  );
  const profile = useMemo(
    () => makeNicheProfile(records.filter((r) => masteryOf(r) >= Mastery.Familiar).map((r) => `${r.packID}/${r.regionID}`), nicheIndex),
    [records],
  );
  const reached = reachedLevel(profile);
  const goal = nextGoal(profile);
  const nichestRef = profile.nichestKey ? parseRegionKey(profile.nichestKey) : null;
  const nichest = nichestRef ? findRegion(nichestRef.packID, nichestRef.regionID) : undefined;
  const recent = [...results].sort((a, b) => b.date - a.date).slice(0, 15);

  return (
    <Screen>
      <Section>
        <Row icon="starFilled" title="Favourites" subtitle={`${Object.keys(favourites).length} starred`} chevron onPress={() => router.push('/you/favourites')} />
        <Separator />
        <Row icon="binoculars" title="Your niches" subtitle={nicheSummary(niches)} chevron onPress={() => router.push('/niches')} />
        <Separator />
        <Row icon="person" title="Account & settings" chevron onPress={() => router.push('/you/account')} />
      </Section>

      <Section header="Your depth" footer="Flags you know (familiar or mastered) at each level.">
        <View style={styles.profile} accessible>
          <View style={[styles.profileIcon, { backgroundColor: `${reached ? NICHE_INFO[reached].color : palette.secondaryText}26` }]}>
            <Icon name={reached ? NICHE_INFO[reached].icon : 'flag'} size={26} color={reached ? NICHE_INFO[reached].color : palette.secondaryText} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: palette.text, fontSize: 22, fontFamily: Fonts.display }}>{profileTitle(profile)}</Text>
            {reached && <NicheMeter level={reached} />}
            {goal && <Text style={{ color: palette.secondaryText, fontSize: 13 }}>{goal}</Text>}
          </View>
        </View>
        {NICHE_LEVELS.map((level) => {
          const known = profile.known[level] ?? 0;
          const total = profile.totals[level] ?? 0;
          return (
            <View key={level}>
              <Separator />
              <View style={styles.levelRow} accessible accessibilityLabel={`${NICHE_INFO[level].title}: ${known} of ${total}`}>
                <View style={styles.inline}>
                  <Icon name={NICHE_INFO[level].icon} size={15} color={NICHE_INFO[level].color} />
                  <Text style={{ color: palette.text, flex: 1, fontSize: 15, fontFamily: Fonts.medium }}>{NICHE_INFO[level].title}</Text>
                  <Text style={{ color: palette.secondaryText, fontVariant: ['tabular-nums'] }}>{formatCount(known)} / {formatCount(total)}</Text>
                </View>
                <ProgressBar value={total > 0 ? known / total : 0} color={NICHE_INFO[level].color} />
              </View>
            </View>
          );
        })}
        {nichest && profile.nichestScore != null && nichestRef && (
          <>
            <Separator />
            <View style={{ padding: 16, gap: 10 }}>
              <Text style={{ color: palette.secondaryText, fontSize: 12, fontWeight: '600' }}>Most niche flag you know</Text>
              <View style={styles.inline}>
                <FlagImage flag={nichest.flag} width={60} height={40} />
                <Text
                  style={{ color: palette.text, fontSize: 17, fontWeight: '600', flex: 1 }}
                  onPress={() => router.push({ pathname: '/region', params: { packId: nichestRef.packID, regionId: nichest.id } })}>
                  {nichest.name}
                </Text>
              </View>
              <NicheSummary score={profile.nichestScore} rank={profile.nichestRank} total={catalog.rankedFlags} />
            </View>
          </>
        )}
      </Section>

      <Section header="Streak" plain>
        <View style={styles.tiles}>
          <StatTile title="Current streak" value={`${streak.current} 🔥`} />
          <StatTile title="Longest streak" value={String(streak.longest)} />
        </View>
        <View style={[styles.week, { backgroundColor: palette.card }]} accessible accessibilityLabel={`Practised on ${week.filter(Boolean).length} of the last 7 days`}>
          {week.map((practised, i) => {
            const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (week.length - 1 - i));
            return (
              <View key={i} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
                <View style={[styles.dayDot, { backgroundColor: practised ? '#F97316' : palette.fill }]} />
                <Text style={{ color: palette.secondaryText, fontSize: 11 }}>{'SMTWTFS'[day.getDay()]}</Text>
              </View>
            );
          })}
        </View>
      </Section>

      <Section header="Stats">
        {([
          ['Flags studied', stats.flagsStudied],
          ['Flags mastered', stats.flagsMastered],
          ['Quizzes played', stats.quizzesPlayed],
          ['Daily challenges', stats.dailyChallenges],
          ['Flashcard sessions', stats.studySessions],
          ['Best sprint', stats.bestSprint],
          ['Packs completed', stats.packsCompleted],
        ] as const).map(([label, value], i) => (
          <View key={label}>
            {i > 0 && <Separator />}
            <ValueRow label={label} value={formatCount(value)} />
          </View>
        ))}
      </Section>

      <Section header={`Achievements · ${Object.keys(unlocks).length} of ${ACHIEVEMENTS.length}`}>
        <View style={styles.badges}>
          {ACHIEVEMENTS.map((achievement) => (
            <AchievementBadge key={achievement.id} achievement={achievement} stats={stats} unlockedAt={unlocks[achievement.id]} />
          ))}
        </View>
      </Section>

      {recent.length > 0 && (
        <Section header="Recent activity">
          {recent.map((result, i) => (
            <View key={result.syncID}>
              {i > 0 && <Separator />}
              <ActivityRow result={result} />
            </View>
          ))}
        </Section>
      )}
    </Screen>
  );
}

function AchievementBadge({ achievement, stats, unlockedAt }: { achievement: Achievement; stats: AchievementStats; unlockedAt?: number }) {
  const palette = usePalette();
  const earned = unlockedAt != null;
  return (
    <View
      style={[styles.badge, { opacity: earned ? 1 : 0.75 }]}
      accessible
      accessibilityLabel={`${achievement.title}, ${earned ? 'earned' : 'not earned yet'}. ${achievement.detail}`}>
      <View style={[styles.badgeIcon, { backgroundColor: earned ? '#FFE9A8' : palette.fill }]}>
        <Icon name={achievement.icon} size={26} color={earned ? '#C79200' : palette.secondaryText} />
      </View>
      <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600', textAlign: 'center' }}>{achievement.title}</Text>
      <Text style={{ color: palette.secondaryText, fontSize: 11, textAlign: 'center' }} numberOfLines={3}>{achievement.detail}</Text>
      {earned ? (
        <Text style={{ color: palette.secondaryText, fontSize: 11 }}>{new Date(unlockedAt).toLocaleDateString()}</Text>
      ) : (
        <ProgressBar value={achievementProgress(achievement, stats)} color="#E0A800" style={{ alignSelf: 'stretch' }} />
      )}
    </View>
  );
}

function ActivityRow({ result }: { result: QuizResult }) {
  const palette = usePalette();
  const title = result.isDaily
    ? 'Daily Challenge'
    : result.mode === STUDY_MODE
      ? 'Flashcards'
      : `${GAME_MODE_INFO[result.mode].title}${result.isSprint ? ' · Sprint' : ''}`;
  return (
    <View style={styles.activity}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.text, fontSize: 15, fontWeight: '500' }}>{catalogEntry(result.packID)?.title ?? result.packID}</Text>
        <Text style={{ color: palette.secondaryText, fontSize: 12 }}>{title}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: palette.text, fontVariant: ['tabular-nums'] }}>{result.correct}/{result.total}</Text>
        <Text style={{ color: palette.secondaryText, fontSize: 12 }}>{new Date(result.date).toLocaleDateString()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  profileIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  levelRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tiles: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  week: { flexDirection: 'row', borderRadius: 12, paddingVertical: 12 },
  dayDot: { width: 22, height: 22, borderRadius: 11 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', padding: 8 },
  badge: { width: '33.33%', alignItems: 'center', gap: 4, padding: 8 },
  badgeIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  activity: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
});
