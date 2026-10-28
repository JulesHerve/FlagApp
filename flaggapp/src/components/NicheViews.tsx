import { StyleSheet, Text, View } from 'react-native';

import { RARITY } from '@/lib/locker';
import { levelForScore, NICHE_INFO, NICHE_LEVELS, NicheLevel, rankDescription } from '@/lib/niche';
import { usePalette } from '@/theme';

import { Icon } from './Icon';
import { ProgressBar } from './ui';

/** Five pips, filled up to a nicheness level. */
export function NicheMeter({ level, pipSize = 6 }: { level: NicheLevel; pipSize?: number }) {
  const palette = usePalette();
  const info = NICHE_INFO[level];
  return (
    <View
      style={{ flexDirection: 'row', gap: pipSize / 2 }}
      accessible
      accessibilityLabel={`Nicheness: ${info.title}, level ${level} of 5`}>
      {NICHE_LEVELS.map((step) => (
        <View
          key={step}
          style={{ width: pipSize * 1.6, height: pipSize, borderRadius: pipSize / 2, backgroundColor: step <= level ? info.color : palette.fill }}
        />
      ))}
    </View>
  );
}

/** A capsule with a level's icon and name. */
export function NicheBadge({ level, compact }: { level: NicheLevel; compact?: boolean }) {
  const info = NICHE_INFO[level];
  return (
    <View
      style={[styles.badge, compact && styles.badgeCompact, { backgroundColor: `${info.color}24` }]}
      accessible
      accessibilityLabel={`Nicheness: ${info.title}`}>
      <Icon name={info.icon} size={compact ? 11 : 13} color={info.color} />
      <Text style={{ color: info.color, fontWeight: '600', fontSize: compact ? 11 : 12 }}>{info.title}</Text>
    </View>
  );
}

/** A collected flag's rarity (its nicheness level, in trading-card terms). */
export function RarityBadge({ level, compact }: { level: NicheLevel; compact?: boolean }) {
  const info = NICHE_INFO[level];
  return (
    <View
      style={[styles.badge, compact && styles.badgeCompact, { backgroundColor: info.color }]}
      accessible
      accessibilityLabel={`Rarity: ${RARITY[level]}`}>
      <Icon name={level === NicheLevel.UltraNiche ? 'sparkles' : info.icon} size={compact ? 11 : 13} color="#FFFFFF" />
      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: compact ? 11 : 12 }}>{RARITY[level]}</Text>
    </View>
  );
}

/** A flag's nicheness: its level, score and where it ranks among every flag in the app. */
export function NicheSummary({ score, rank, total }: { score: number; rank?: number | null; total?: number }) {
  const palette = usePalette();
  const level = levelForScore(score);
  const info = NICHE_INFO[level];
  return (
    <View style={{ gap: 8 }} accessible>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <NicheBadge level={level} />
        <View style={{ flex: 1 }} />
        <Text style={{ color: info.color, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{Math.round(score)} / 100</Text>
      </View>
      <ProgressBar value={score / 100} color={info.color} />
      {rank != null && total != null && total > 0 && (
        <Text style={{ color: palette.secondaryText, fontSize: 13 }}>{rankDescription(rank, total)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  badgeCompact: { paddingHorizontal: 6, paddingVertical: 2 },
});
