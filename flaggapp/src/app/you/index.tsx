import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { NicheMeter, NicheSummary } from '@/components/NicheViews';
import { Bunting, Pennant } from '@/components/Pennant';
import { StreakHero } from '@/components/TodayCards';
import { ProgressBar, Row, Screen, Section, Separator, ValueRow } from '@/components/ui';
import { DoneButton } from '@/components/SheetButtons';
import { catalog, findRegion, nicheIndex, packSizes, parseRegionKey } from '@/data/catalog';
import { shelfStats } from '@/data/directory';
import { t } from '@/i18n';
import { achievementProgress, ACHIEVEMENTS, computeStats, groupOf, type AchievementStats } from '@/lib/achievements';
import { makeNicheProfile, NICHE_INFO, NICHE_LEVELS, nextGoal, profileTitle, reachedLevel, formatCount } from '@/lib/niche';
import { nicheSummary } from '@/lib/niches';
import { Mastery, masteryOf } from '@/lib/srs';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** You: your streak first, then your depth, stats and achievements, and links to your niches and settings. */
export default function YouScreen() {
  const palette = usePalette();
  const now = useNow();
  const reviews = useAppStore((s) => s.reviews);
  const results = useAppStore((s) => s.results);
  const favourites = useAppStore((s) => s.favourites);
  const unlocks = useAppStore((s) => s.achievements);
  const niches = useAppStore((s) => s.niches) ?? [];

  const records = useMemo(() => Object.values(reviews), [reviews]);
  const stats = useMemo(
    () => computeStats({
      reviews: records, results, favourites: Object.keys(favourites).length, packSizes, niche: nicheIndex,
      shelf: shelfStats(favourites), now,
    }),
    [records, results, favourites, now],
  );
  const profile = useMemo(
    () => makeNicheProfile(records.filter((r) => masteryOf(r) >= Mastery.Familiar).map((r) => `${r.packID}/${r.regionID}`), nicheIndex),
    [records],
  );
  const reached = reachedLevel(profile);
  const goal = nextGoal(profile);
  const nichestRef = profile.nichestKey ? parseRegionKey(profile.nichestKey) : null;
  const nichest = nichestRef ? findRegion(nichestRef.packID, nichestRef.regionID) : undefined;

  return (
    <Screen>
      <DoneButton />
      <View style={[styles.streak, { backgroundColor: palette.card }]}>
        <StreakHero />
      </View>

      <AchievementsPreview stats={stats} unlocks={unlocks} />

      <Section>
        <Row icon="binoculars" title={t('Your niches')} subtitle={nicheSummary(niches)} chevron onPress={() => router.push('/niches')} />
        <Separator />
        <Row icon="person" title={t('Account & settings')} chevron onPress={() => router.push('/you/account')} />
      </Section>

      <Section header={t('Your depth')} footer={t('Flags you know (familiar or mastered) at each level.')}>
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
              <View style={styles.levelRow} accessible accessibilityLabel={t('{title}: {known} of {total}', { title: NICHE_INFO[level].title, known, total })}>
                <View style={styles.inline}>
                  <Icon name={NICHE_INFO[level].icon} size={15} color={NICHE_INFO[level].color} />
                  <Text style={{ color: palette.text, flex: 1, fontSize: 15, fontFamily: Fonts.medium }}>{NICHE_INFO[level].title}</Text>
                  <Text style={{ color: palette.secondaryText, fontVariant: ['tabular-nums'] }}>{formatCount(known)} / {formatCount(total)}</Text>
                </View>
                <ProgressBar value={total > 0 ? known / total : 0} color={palette.ink} height={6} />
              </View>
            </View>
          );
        })}
        {nichest && profile.nichestScore != null && nichestRef && (
          <>
            <Separator />
            <View style={{ padding: 16, gap: 10 }}>
              <Text style={{ color: palette.secondaryText, fontSize: 12, fontFamily: Fonts.semibold }}>{t('Most niche flag you know')}</Text>
              <View style={styles.inline}>
                <FlagImage flag={nichest.flag} width={64} height={44} cornerRadius={0} mat={2} />
                <Text
                  style={{ color: palette.text, fontSize: 17, fontFamily: Fonts.semibold, flex: 1 }}
                  onPress={() => router.push({ pathname: '/region', params: { packId: nichestRef.packID, regionId: nichest.id } })}>
                  {nichest.name}
                </Text>
              </View>
              <NicheSummary score={profile.nichestScore} rank={profile.nichestRank} total={catalog.rankedFlags} />
            </View>
          </>
        )}
      </Section>

      <Section header={t('Stats')}>
        {([
          [t('Flags studied'), stats.flagsStudied],
          [t('Flags mastered'), stats.flagsMastered],
          [t('Quizzes played'), stats.quizzesPlayed],
          [t('Daily challenges'), stats.dailyChallenges],
          [t('Flashcard sessions'), stats.studySessions],
          [t('Best sprint'), stats.bestSprint],
          [t('Packs completed'), stats.packsCompleted],
        ] as const).map(([label, value], i) => (
          <View key={label}>
            {i > 0 && <Separator />}
            <ValueRow label={label} value={formatCount(value)} />
          </View>
        ))}
      </Section>


    </Screen>
  );
}

/** A line of bunting on the You page: your latest pennants, and the way to all of them. */
function AchievementsPreview({ stats, unlocks }: { stats: AchievementStats; unlocks: Record<string, number> }) {
  const palette = usePalette();
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(screenWidth, 600) - 32 - 24;
  const itemWidth = Math.min(72, Math.floor((width - 48) / 4));
  const earnedIDs = Object.keys(unlocks).sort((a, b) => unlocks[b] - unlocks[a]);
  // Latest four earned, topped up with the ones you're closest to.
  const closest = ACHIEVEMENTS.filter((a) => unlocks[a.id] == null)
    .sort((a, b) => achievementProgress(b, stats) - achievementProgress(a, stats));
  const shown = [...earnedIDs.map((id) => ACHIEVEMENTS.find((a) => a.id === id)!).filter(Boolean), ...closest].slice(0, 4);
  return (
    <Pressable
      onPress={() => router.push('/you/achievements')}
      accessibilityRole="button"
      accessibilityLabel={t('Achievements, {earned} of {count} earned', { earned: earnedIDs.length, count: ACHIEVEMENTS.length })}
      style={[styles.bunting, { backgroundColor: palette.card }]}>
      <View style={styles.inline}>
        <Text style={{ flex: 1, color: palette.text, fontFamily: Fonts.displayBold, fontSize: 18 }}>{t('Achievements')}</Text>
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 12 }}>{t('{value} OF {goal}', { value: earnedIDs.length, goal: ACHIEVEMENTS.length })}</Text>
        <Icon name="chevronRight" size={14} color={palette.tertiaryText} />
      </View>
      <Bunting width={width} itemWidth={itemWidth} count={shown.length}>
        {(index, rope) => {
          const achievement = shown[index];
          const group = groupOf(achievement.id);
          return (
            <View style={{ alignItems: 'center' }}>
              <Pennant icon={achievement.icon} color={group.color} tint={group.tint} earned={unlocks[achievement.id] != null}
                progress={achievementProgress(achievement, stats)} width={itemWidth - 14} rope={rope} />
              <Text style={{ color: palette.secondaryText, fontFamily: Fonts.semibold, fontSize: 11, marginTop: 4, textAlign: 'center' }} numberOfLines={1}>
                {achievement.title}
              </Text>
            </View>
          );
        }}
      </Bunting>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  profileIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  levelRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streak: { borderRadius: 22, padding: 16, marginBottom: 20 },
  bunting: { borderRadius: 22, padding: 12, gap: 12, marginBottom: 20 },
});
