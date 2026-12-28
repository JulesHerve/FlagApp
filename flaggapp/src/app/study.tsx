import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { FramedFlag } from '@/components/ColourField';
import { Icon } from '@/components/Icon';
import { NicheBadge } from '@/components/NicheViews';
import { QuizFlag } from '@/components/QuizParts';
import { ShelfButton } from '@/components/ShelfButton';
import { Display, Mono } from '@/components/Specimen';
import { Button, EmptyState, ProgressBar, StatTile } from '@/components/ui';
import { CloseButton } from '@/components/SheetButtons';
import { isQuizzable, type Region } from '@/data/catalog';
import { t } from '@/i18n';
import { levelForScore } from '@/lib/niche';
import { pickRegions } from '@/lib/quiz';
import { STUDY_MODE } from '@/lib/records';
import { ReviewGrade } from '@/lib/srs';
import { nativeChrome } from '@/lib/nativeChrome';
import { recordResult, recordReview } from '@/services/activity';
import { useLaunch } from '@/state/launch';
import { statesForPack, useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

const DECK_SIZE = 20;

/** Flashcards: see the flag, think of the name, flip, then say how well you knew it. */
export default function StudyScreen() {
  const palette = usePalette();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.min(windowWidth, 560) - 32;
  const launch = useLaunch((s) => s.study);
  // Due cards first, then new ones (easiest first), then upcoming reviews.
  const [cards] = useState<Region[]>(() =>
    launch
      ? pickRegions(launch.regions.filter(isQuizzable), statesForPack(useAppStore.getState().reviews, launch.pack.id), DECK_SIZE)
      : [],
  );
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [counts, setCounts] = useState<Record<ReviewGrade, number>>({
    [ReviewGrade.Again]: 0, [ReviewGrade.Hard]: 0, [ReviewGrade.Good]: 0, [ReviewGrade.Easy]: 0,
  });
  const [isSaved, setIsSaved] = useState(false);
  const [rotation] = useState(() => new Animated.Value(0));

  if (!launch) return <EmptyState icon="cards" title={t('Nothing to study')} message={t('Open flashcards from a pack.')} />;

  const save = (reviewed: number, knew: number) => {
    if (isSaved || reviewed === 0) return;
    setIsSaved(true);
    recordResult({ packID: launch.pack.id, mode: STUDY_MODE, correct: knew, total: reviewed, bestStreak: 0, isDaily: false, isSprint: false });
  };

  const flip = (toBack: boolean) => {
    setIsFlipped(toBack);
    Animated.spring(rotation, { toValue: toBack ? 180 : 0, useNativeDriver: true, friction: 8, tension: 60 }).start();
  };

  const grade = (region: Region, value: ReviewGrade) => {
    recordReview(launch.pack.id, region.id, value);
    const next = { ...counts, [value]: counts[value] + 1 };
    setCounts(next);
    // Turn the next card face-down without animating, so its answer isn't shown.
    rotation.setValue(0);
    setIsFlipped(false);
    setIndex(index + 1);
    if (index + 1 >= cards.length) {
      save(index + 1, next[ReviewGrade.Good] + next[ReviewGrade.Easy] + next[ReviewGrade.Hard]);
    }
  };

  const close = () => {
    save(index, counts[ReviewGrade.Good] + counts[ReviewGrade.Easy] + counts[ReviewGrade.Hard]);
    router.back();
  };

  const header = nativeChrome ? (
    <>
      <Stack.Screen options={{ title: launch.pack.title }} />
      <CloseButton onPress={close} label={t('End study session')} />
    </>
  ) : (
    <Stack.Screen
      options={{
        title: launch.pack.title,
        headerLeft: () => (
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('End study session')} hitSlop={12}>
            <Icon name="xmark" size={20} color={palette.secondaryText} />
          </Pressable>
        ),
      }}
    />
  );

  if (cards.length === 0) {
    return (
      <>
        {header}
        <EmptyState icon="cards" title={t('Nothing to study')} message={t('This pack has no flags to study.')} />
      </>
    );
  }

  if (index >= cards.length) {
    return (
      <ScrollView contentContainerStyle={styles.summary}>
        {header}
        <Icon name="checkmarkCircle" size={64} color={palette.success} />
        <Display style={styles.summaryTitle}>{t('Session complete')}</Display>
        <View style={styles.tiles}>
          <StatTile title={t('Knew it')} value={String(counts[ReviewGrade.Good] + counts[ReviewGrade.Easy])} />
          <StatTile title={t('Hard')} value={String(counts[ReviewGrade.Hard])} />
          <StatTile title={t('Again')} value={String(counts[ReviewGrade.Again])} />
        </View>
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 15, textAlign: 'center' }}>{t('Cards you missed will come back soon; the ones you knew are scheduled further out.')}</Text>
        <Button title={t('Done')} onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
      </ScrollView>
    );
  }

  const region = cards[index];
  const frontRotate = rotation.interpolate({ inputRange: [0, 180], outputRange: ['0deg', '180deg'] });
  const backRotate = rotation.interpolate({ inputRange: [0, 180], outputRange: ['180deg', '360deg'] });

  return (
    <ScrollView contentContainerStyle={styles.page}>
      {header}
      <ProgressBar value={index / cards.length} color={palette.tint} height={6} />
      <Mono style={{ textAlign: 'center', fontSize: 13 }}>{t('Card {number} of {total}', { number: index + 1, total: cards.length })}</Mono>

      <Pressable
        onPress={() => flip(!isFlipped)}
        accessibilityRole="button"
        accessibilityHint={isFlipped ? undefined : t('Shows the answer')}
        accessibilityLabel={isFlipped ? region.name : t('Which flag is this?')}
        style={styles.cardArea}>
        <Animated.View style={[styles.card, { backgroundColor: palette.card, transform: [{ perspective: 1000 }, { rotateY: frontRotate }] }]}>
          <QuizFlag flag={region.flag} width={cardWidth - 32} />
          <Text style={{ color: palette.text, fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 }}>{t('What is this flag called?')}</Text>
          <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14 }}>{t('Tap to flip')}</Text>
        </Animated.View>
        <Animated.View style={[styles.card, styles.back, { backgroundColor: palette.card, transform: [{ perspective: 1000 }, { rotateY: backRotate }] }]}>
          <FramedFlag flag={region.flag} maxWidth={150} maxHeight={96} />
          <Display style={styles.answer} adjustsFontSizeToFit numberOfLines={2}>{region.name}</Display>
          {region.localName ? <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 18 }}>{region.localName}</Text> : null}
          {region.niche != null && <NicheBadge level={levelForScore(region.niche)} />}
          {region.aliases?.length ? (
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14, textAlign: 'center' }}>{t('Also: {names}', { names: region.aliases.slice(0, 3).join(', ') })}</Text>
          ) : null}
          {region.note ? <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14, textAlign: 'center' }}>{region.note}</Text> : null}
          <ShelfButton packID={launch.pack.id} regionID={region.id} />
        </Animated.View>
      </Pressable>

      {isFlipped ? (
        <View style={styles.grades}>
          {([
            [t('Again'), ReviewGrade.Again, palette.ink],
            [t('Hard'), ReviewGrade.Hard, palette.hard],
            [t('Good'), ReviewGrade.Good, palette.tintFill],
            [t('Easy'), ReviewGrade.Easy, '#A39E98'],
          ] as const).map(([title, value, color]) => (
            <Button key={title} title={title} color={color} size="small" style={{ flex: 1 }} onPress={() => grade(region, value)} />
          ))}
        </View>
      ) : (
        <Button title={t('Show answer')} onPress={() => flip(true)} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16, flexGrow: 1 },
  cardArea: { minHeight: 340 },
  card: {
    minHeight: 340, borderRadius: 22, padding: 16, alignItems: 'center', justifyContent: 'center', gap: 12,
    backfaceVisibility: 'hidden', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  back: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  answer: { fontSize: 32, lineHeight: 36, textAlign: 'center' },
  grades: { flexDirection: 'row', gap: 8 },
  summary: { alignItems: 'center', gap: 20, padding: 24, flexGrow: 1, justifyContent: 'center' },
  summaryTitle: { fontSize: 32, textAlign: 'center' },
  tiles: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
});
