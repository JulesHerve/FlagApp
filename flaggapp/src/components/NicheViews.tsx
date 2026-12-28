import { Text, View } from 'react-native';

import { t } from '@/i18n';
import { levelForScore, NICHE_INFO, NICHE_LEVELS, NicheLevel, rankDescription } from '@/lib/niche';
import { Fonts, usePalette } from '@/theme';

import { DepthBar, DepthTag } from './Specimen';

/** Five pips, filled up to a depth level; the last filled pip is gules. */
export function NicheMeter({ level, pipSize = 6 }: { level: NicheLevel; pipSize?: number }) {
  const palette = usePalette();
  const info = NICHE_INFO[level];
  return (
    <View
      style={{ flexDirection: 'row', gap: pipSize / 2 }}
      accessible
      accessibilityLabel={t('Depth: {title}, level {level} of {segments}', { title: info.title, level, segments: 5 })}>
      {NICHE_LEVELS.map((step) => (
        <View
          key={step}
          style={{
            width: pipSize * 1.6,
            height: pipSize,
            borderRadius: pipSize / 2,
            backgroundColor: step < level ? palette.ink : step === level ? palette.tint : palette.fill,
          }}
        />
      ))}
    </View>
  );
}

/** A level's catalogue tag: "REGIONAL". */
export function NicheBadge({ level, compact }: { level: NicheLevel; compact?: boolean }) {
  return <DepthTag label={NICHE_INFO[level].title} level={level} size={compact ? 'small' : 'regular'} />;
}

/** A flag's depth: its level, score and where it ranks among every flag in the app. */
export function NicheSummary({ score, rank, total }: { score: number; rank?: number | null; total?: number }) {
  const palette = usePalette();
  const level = levelForScore(score);
  return (
    <View style={{ gap: 10 }} accessible>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <NicheBadge level={level} />
        <View style={{ flex: 1 }} />
        <Text style={{ color: palette.text, fontFamily: Fonts.bold, fontSize: 15 }}>{t('Depth {score} / 100', { score: Math.round(score) })}</Text>
      </View>
      <DepthBar level={level} thickness={5} />
      {rank != null && total != null && total > 0 && (
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14, lineHeight: 20 }}>{rankDescription(rank, total)}</Text>
      )}
    </View>
  );
}
