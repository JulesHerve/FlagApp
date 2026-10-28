import { Text, View } from 'react-native';

import { levelForScore, NICHE_INFO, NICHE_LEVELS, NicheLevel, rankDescription } from '@/lib/niche';
import { Fonts, Tinctures, usePalette } from '@/theme';

import { DepthBar, DepthTag, Mono } from './Specimen';

/** Five pips, filled up to a depth level; the last filled pip is gules. */
export function NicheMeter({ level, pipSize = 6 }: { level: NicheLevel; pipSize?: number }) {
  const palette = usePalette();
  const info = NICHE_INFO[level];
  return (
    <View
      style={{ flexDirection: 'row', gap: pipSize / 2 }}
      accessible
      accessibilityLabel={`Depth: ${info.title}, level ${level} of 5`}>
      {NICHE_LEVELS.map((step) => (
        <View
          key={step}
          style={{
            width: pipSize * 1.6,
            height: pipSize,
            borderRadius: pipSize / 2,
            backgroundColor: step < level ? palette.ink : step === level ? Tinctures.gules : palette.fill,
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
        <Mono style={{ color: palette.text, fontSize: 13 }} bold>DEPTH {Math.round(score)} / 100</Mono>
      </View>
      <DepthBar level={level} />
      {rank != null && total != null && total > 0 && (
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 13 }}>{rankDescription(rank, total)}</Text>
      )}
    </View>
  );
}
