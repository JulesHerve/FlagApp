import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Bunting, iconOn, Pennant, PennantCaption } from '@/components/Pennant';
import { Screen } from '@/components/ui';
import { locale, t } from '@/i18n';
import {
  achievementProgress, ACHIEVEMENT_GROUPS, ACHIEVEMENTS, type Achievement, type AchievementGroup, type AchievementStats,
} from '@/lib/achievements';
import { formatCount } from '@/lib/niche';
import { useAchievementStats } from '@/state/achievementStats';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

const PER_LINE = 4;
const byID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

const shortDate = (time: number) =>
  new Date(time).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

/** Achievements as bunting: one line of pennants per group, coloured in as you earn them. */
export default function AchievementsScreen() {
  const palette = usePalette();
  const stats = useAchievementStats();
  const unlocks = useAppStore((s) => s.achievements);
  const earned = ACHIEVEMENTS.filter((a) => unlocks[a.id] != null).length;
  return (
    <Screen>
      <View style={styles.header} accessible accessibilityLabel={t('{earned} of {count} achievements earned', { earned, count: ACHIEVEMENTS.length })}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flex: 1 }}>
          <Text style={[styles.count, { color: palette.text }]}>{earned}</Text>
          <Text style={[styles.countOf, { color: palette.secondaryText }]}>{t('of {count} flying', { count: ACHIEVEMENTS.length })}</Text>
        </View>
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14, textAlign: 'right', maxWidth: 150 }}>{t('Colour fills up as you get closer.')}</Text>
      </View>
      {ACHIEVEMENT_GROUPS.map((group) => (
        <GroupLine key={group.id} group={group} stats={stats} unlocks={unlocks} />
      ))}
    </Screen>
  );
}

function GroupLine({ group, stats, unlocks }: { group: AchievementGroup; stats: AchievementStats; unlocks: Record<string, number> }) {
  const palette = usePalette();
  const { width: screenWidth } = useWindowDimensions();
  const [selected, setSelected] = useState<string | null>(null);
  const achievements = group.ids.map((id) => byID.get(id)).filter((a): a is Achievement => a != null);
  const earnedCount = achievements.filter((a) => unlocks[a.id] != null).length;
  const width = Math.min(screenWidth, 600) - 32 - 24;
  const itemWidth = Math.min(80, Math.floor((width - 8 - (PER_LINE + 1) * 8) / PER_LINE));
  const lines: Achievement[][] = [];
  for (let i = 0; i < achievements.length; i += PER_LINE) lines.push(achievements.slice(i, i + PER_LINE));
  const chosen = selected ? byID.get(selected) : undefined;

  return (
    <View style={[styles.group, { backgroundColor: palette.card, borderColor: palette.separator }]}>
      <View style={styles.groupHeader}>
        <View style={[styles.swatch, { backgroundColor: group.color }]} />
        <Text style={[styles.groupTitle, { color: palette.text }]}>{group.title}</Text>
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 12 }}>{earnedCount}/{achievements.length}</Text>
      </View>
      {lines.map((line, lineIndex) => (
        <Bunting key={lineIndex} width={width} itemWidth={itemWidth} count={line.length}>
          {(index, rope) => {
            const achievement = line[index];
            const unlockedAt = unlocks[achievement.id];
            const earned = unlockedAt != null;
            const progress = achievementProgress(achievement, stats);
            const caption = earned
              ? shortDate(unlockedAt)
              : `${formatCount(Math.min(achievement.value(stats), achievement.goal))}/${formatCount(achievement.goal)}`;
            return (
              <Pressable
                onPress={() => setSelected((s) => (s === achievement.id ? null : achievement.id))}
                accessibilityRole="button"
                accessibilityLabel={`${achievement.title}, ${earned ? t('earned {date}', { date: new Date(unlockedAt).toLocaleDateString(locale()) }) : t('{percent}% of the way', { percent: Math.round(progress * 100) })}. ${achievement.detail}`}
                accessibilityState={{ selected: selected === achievement.id }}
                style={{ alignItems: 'center' }}>
                <View style={{ opacity: selected && selected !== achievement.id ? 0.55 : 1 }}>
                  <Pennant icon={achievement.icon} color={group.color} tint={group.tint} earned={earned} progress={progress} width={itemWidth - 10} rope={rope} />
                </View>
                <PennantCaption title={achievement.title} caption={caption} width={itemWidth} />
              </Pressable>
            );
          }}
        </Bunting>
      ))}
      {chosen && <Detail achievement={chosen} group={group} stats={stats} unlockedAt={unlocks[chosen.id]} />}
    </View>
  );
}

function Detail({ achievement, group, stats, unlockedAt }: {
  achievement: Achievement; group: AchievementGroup; stats: AchievementStats; unlockedAt?: number;
}) {
  const palette = usePalette();
  const progress = achievementProgress(achievement, stats);
  const value = Math.min(achievement.value(stats), achievement.goal);
  return (
    <View style={[styles.detail, { backgroundColor: palette.fill }]}>
      <View style={[styles.detailIcon, { backgroundColor: unlockedAt != null ? group.color : palette.card }]}>
        <Icon name={achievement.icon} size={22} color={unlockedAt != null ? iconOn(group.color) : palette.secondaryText} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: palette.text, fontFamily: Fonts.displayBold, fontSize: 17 }}>{achievement.title}</Text>
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14 }}>{achievement.detail}</Text>
        {unlockedAt != null ? (
          <Text style={{ color: palette.text, fontFamily: Fonts.semibold, fontSize: 13 }}>{t('Earned {date}', { date: shortDate(unlockedAt) })}</Text>
        ) : (
          <View style={{ gap: 4 }}>
            <View style={[styles.track, { backgroundColor: palette.card }]}>
              <View style={{ width: `${Math.round(progress * 100)}%`, height: '100%', backgroundColor: group.color, borderRadius: 3 }} />
            </View>
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 11 }}>{t('{value} OF {goal}', { value: formatCount(value), goal: formatCount(achievement.goal) })}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, paddingHorizontal: 4 },
  count: { fontFamily: Fonts.display, fontSize: 52, lineHeight: 56, letterSpacing: -2 },
  countOf: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
  group: { borderRadius: 20, borderWidth: 1, padding: 12, paddingBottom: 16, gap: 14, marginBottom: 16 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: '#141312' },
  groupTitle: { fontFamily: Fonts.bold, fontSize: 19, letterSpacing: -0.3, flex: 1 },
  detail: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 14 },
  detailIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
});
