import type { ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { flagShape, flagTone } from '@/data/directory';
import type { FlagSource } from '@/data/types';
import { t } from '@/i18n';
import { INK } from '@/lib/flagTone';
import { levelForScore, NICHE_INFO, NICHE_LEVELS } from '@/lib/niche';
import { Fonts, usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { TAG_MAX_SCALE } from './Specimen';

/** A flag in a thin white frame, lifted off a colour field, in its own proportions. */
export function FramedFlag({ flag, maxWidth, maxHeight }: { flag: FlagSource; maxWidth: number; maxHeight: number }) {
  const shape = flag.asset ? flagShape(flag.asset) : undefined;
  const aspect = shape ? shape[1] / shape[0] : 2 / 3;
  const width = Math.min(maxWidth, maxHeight / aspect);
  const height = width * aspect;
  return <FlagImage flag={flag} width={width + 4} height={height + 4} cornerRadius={0} mat={2} shadow="lifted" />;
}

/**
 * A flag on a rounded tile of its own main colour, as in Favourites: used wherever flags are
 * shown as a grid or a row of cards.
 */
export function ColourTile({ flag, width, height, radius = 12, children, style }: {
  flag: FlagSource;
  width: number;
  height: number;
  radius?: number;
  /** Drawn over the tile, e.g. a depth tag in a corner. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const pad = Math.max(8, Math.round(Math.min(width, height) * 0.14));
  return (
    <View style={[styles.tile, { width, height, borderRadius: radius, backgroundColor: flagTone(flag.asset).background }, style]}>
      <FramedFlag flag={flag} maxWidth={width - pad * 2} maxHeight={height - pad * 2} />
      {children}
    </View>
  );
}

/** Five dashes filled up to a flag's depth level, in the field's text colour. */
export function DepthLadder({ score, color, style }: { score: number; color: string; style?: StyleProp<ViewStyle> }) {
  const steps = NICHE_LEVELS.indexOf(levelForScore(score)) + 1;
  return (
    <View style={[styles.ladder, style]} accessible accessibilityLabel={t('Depth level {level} of {segments}', { level: steps, segments: 5 })}>
      {NICHE_LEVELS.map((_, i) => (
        <View key={i} style={[styles.dash, { backgroundColor: color, opacity: i < steps ? 1 : 0.22 }]} />
      ))}
    </View>
  );
}

/** A level tag in the field's colours: text-coloured, with the field colour as its text. */
export function FieldTag({ label, color, background }: { label: string; color: string; background: string }) {
  const height = 22 * Math.max(1, Math.min(useWindowDimensions().fontScale, TAG_MAX_SCALE));
  const notch = height * 0.35;
  return (
    <View style={{ flexDirection: 'row', height }}>
      <View style={{ justifyContent: 'center', paddingLeft: 8, paddingRight: 2, backgroundColor: color, borderTopLeftRadius: 2, borderBottomLeftRadius: 2 }}>
        <Text maxFontSizeMultiplier={TAG_MAX_SCALE} numberOfLines={1} style={{ fontFamily: Fonts.heavy, fontSize: 11, letterSpacing: 0.9, color: background }}>{label.toUpperCase()}</Text>
      </View>
      <Svg width={notch + 2} height={height}>
        <Path d={`M0 0H${notch + 2}L2 ${height / 2}L${notch + 2} ${height}H0Z`} fill={color} />
      </Svg>
    </View>
  );
}

/**
 * A flag on its own main colour, with its depth: Today's specimen and the specimen share
 * image. The field colour and text colour come from flag-tones.json (src/lib/flagTone.ts),
 * the same as the home-screen widget.
 */
export function ColourFieldPoster({ flag, name, place, number, score, percentile, width, footer, style }: {
  flag: FlagSource;
  name: string;
  /** "Province · Thailand" */
  place?: string;
  /** "No. 0417" */
  number?: string;
  /** Depth, 0–100. */
  score?: number | null;
  /** "More niche than 98%" */
  percentile?: number | null;
  width: number;
  /** Shown at the foot, e.g. the brand on a share image. */
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const tone = flagTone(flag.asset);
  const text = tone.text === 'white' ? '#FFFFFF' : INK;
  const pad = Math.round(width * 0.055);
  const depth = score != null ? Math.round(score) : null;
  return (
    <View style={[styles.card, { backgroundColor: tone.background, padding: pad, borderRadius: Math.round(width * 0.07) }, style]}>
      <View style={styles.row}>
        <Text style={[styles.mono, { color: text, fontSize: Math.max(11, width * 0.032) }]}>{number}</Text>
        {depth != null && <FieldTag label={NICHE_INFO[levelForScore(depth)].title} color={text} background={tone.background} />}
      </View>
      <View style={{ alignItems: 'center', marginTop: pad * 1.1, marginBottom: pad * 1.2 }}>
        <FramedFlag flag={flag} maxWidth={width - pad * 2 - 4} maxHeight={width * 0.56} />
      </View>
      <View style={[styles.row, { alignItems: 'flex-end', gap: pad }]}>
        <View style={{ flex: 1, gap: 6 }}>
          {depth != null && <DepthLadder score={depth} color={text} />}
          <Text style={[styles.name, { color: text, fontSize: width * 0.085 }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6}>
            {name}
          </Text>
          {place ? <Text style={[styles.place, { color: text, fontSize: Math.max(13, width * 0.038) }]} numberOfLines={1}>{place}</Text> : null}
        </View>
        {depth != null && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.mono, { color: text, opacity: 0.85, fontSize: Math.max(10, width * 0.028) }]}>{t('Depth')}</Text>
            <Text style={[styles.depth, { color: text, fontSize: width * 0.2, lineHeight: width * 0.21 }]} accessibilityLabel={t('Depth {depth}', { depth })}>
              {depth}
            </Text>
            {percentile ? (
              <Text style={[styles.place, { color: text, fontSize: Math.max(11, width * 0.03) }]}>{t('More niche than {percentile}%', { percentile })}</Text>
            ) : null}
          </View>
        )}
      </View>
      {footer}
    </View>
  );
}

/**
 * A flag as a specimen card: its colour field on top (number, level tag and the framed flag)
 * over a white panel with the name, place, depth ladder and the depth number. Today and the
 * flag page.
 */
export function ColourFieldCard({ flag, name, place, number, score, percentile, width, fieldHeight, style }: {
  flag: FlagSource;
  name: string;
  /** "State flag · Palau" */
  place?: string;
  /** "No. 3706" */
  number?: string;
  /** Depth, 0–100. */
  score?: number | null;
  /** "More niche than 97%" */
  percentile?: number | null;
  width: number;
  /** Height of the colour field; defaults to about 0.6 of the width. */
  fieldHeight?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const tone = flagTone(flag.asset);
  const text = tone.text === 'white' ? '#FFFFFF' : INK;
  const depth = score != null ? Math.round(score) : null;
  const field = fieldHeight ?? Math.round(width * 0.6);
  return (
    <View style={[styles.panelCard, { width, backgroundColor: palette.card, borderColor: palette.separator }, style]}>
      <View style={{ height: field, backgroundColor: tone.background, paddingHorizontal: 16, paddingTop: 14 }}>
        <View style={styles.row}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: text }}>{number}</Text>
          {depth != null && <FieldTag label={NICHE_INFO[levelForScore(depth)].title} color={text} background={tone.background} />}
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 14 }}>
          <FramedFlag flag={flag} maxWidth={width - 80} maxHeight={field - 62} />
        </View>
      </View>
      <View style={styles.panel}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.panelName, { color: palette.text }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{name}</Text>
          {place ? <Text style={{ fontFamily: Fonts.body, fontSize: 15, color: palette.secondaryText }} numberOfLines={1}>{place}</Text> : null}
          {depth != null && (
            <View style={[styles.row, { justifyContent: 'flex-start', gap: 12, marginTop: 10 }]}>
              <DepthLadder score={depth} color={palette.text} style={{ width: 100 }} />
              {percentile ? <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: palette.secondaryText, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{t('More niche than {percentile}%', { percentile })}</Text> : null}
            </View>
          )}
        </View>
        {depth != null && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: 13, color: palette.secondaryText }}>{t('Depth')}</Text>
            <Text style={[styles.panelDepth, { color: palette.text }]} accessibilityLabel={t('Depth {depth}', { depth })}>{depth}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  panelCard: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  panel: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, gap: 12 },
  panelName: { fontFamily: Fonts.bold, fontSize: 26, letterSpacing: -0.6 },
  panelDepth: { fontFamily: Fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: -1.5 },
  card: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mono: { fontFamily: Fonts.bold },
  frame: {
    backgroundColor: '#FFFFFF',
    padding: 2,
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  ladder: { flexDirection: 'row', gap: 4, maxWidth: 170 },
  dash: { flex: 1, height: 4, borderRadius: 2 },
  name: { fontFamily: Fonts.display, letterSpacing: -0.8 },
  place: { fontFamily: Fonts.semibold, opacity: 0.9 },
  depth: { fontFamily: Fonts.display, letterSpacing: -3 },
});
