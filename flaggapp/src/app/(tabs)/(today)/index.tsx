import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ColourFieldCard } from '@/components/ColourField';
import { GlassIconButton } from '@/components/Glass';
import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { ProfileButton, StatsButton } from '@/components/ProfileButton';
import { AddToShelfButton } from '@/components/ShelfButton';
import { Display, Mono } from '@/components/Specimen';
import { LeaderboardCard } from '@/components/Social';
import { DailyChallengeCard } from '@/components/TodayCards';
import { Caption } from '@/components/ui';
import { catalog, catalogEntry, dailyFlags } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import { locale, t } from '@/i18n';
import { flagOfTheDay, streakSummary } from '@/lib/daily';
import { nativeChrome } from '@/lib/nativeChrome';
import { dexNumber } from '@/lib/directory';
import { nicheFeed, nichePacks } from '@/lib/niches';
import { placeOf } from '@/lib/specimen';
import { dayNumber } from '@/lib/random';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

const packsByNiche = nichePacks(catalog);

/** Today: your streak, the flag of the day on its own colour, the daily challenge, and picks from your niches. */
export default function TodayScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const now = useNow();
  const niches = useAppStore((s) => s.niches) ?? [];
  const specimen = flagOfTheDay(now, dailyFlags);
  const feed = nicheFeed(niches, packsByNiche, flagDirectory, dayNumber(now));
  const date = now.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
  const place = specimen ? placeOf(specimen.packTitle, catalogEntry(specimen.packID)?.english) : null;
  const openFlag = (packId: string, regionId: string) => router.push({ pathname: '/region', params: { packId, regionId } });

  const width = Math.min(windowWidth, 700) - 32;
  const percentile = specimen?.nicheRank && catalog.rankedFlags
    ? Math.min(99, Math.max(1, Math.round((specimen.nicheRank / catalog.rankedFlags) * 100)))
    : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      // iOS: under the native bar, which insets the page. Elsewhere the page adds the safe
      // area itself, so the date sits right under the status bar.
      contentInsetAdjustmentBehavior={nativeChrome ? 'automatic' : 'never'}
      scrollIndicatorInsets={nativeChrome ? undefined : { top: insets.top }}
      contentContainerStyle={[styles.page, !nativeChrome && { paddingTop: insets.top + 4 }]}>
      {nativeChrome ? (
        <>
          {/* The large title "Today" is the navigation bar's; Settings and You are its buttons. */}
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Button icon="trophy" accessibilityLabel={t('Your streak, achievements and stats')} onPress={() => router.push('/you')} />
            <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel={t('Account & settings')} onPress={() => router.push('/you/account')} />
          </Stack.Toolbar>
          <View style={styles.header}>
            <Mono style={{ flex: 1 }}>{date}</Mono>
            <StreakPill />
          </View>
        </>
      ) : (
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Mono>{date}</Mono>
            <Display style={{ fontSize: 34, lineHeight: 38 }}>{t('Today')}</Display>
          </View>
          <StreakPill />
          <StatsButton />
          <ProfileButton />
        </View>
      )}

      {specimen && (
        <View style={{ gap: 10 }}>
          <Pressable
            onPress={() => openFlag(specimen.packID, specimen.regionID)}
            accessibilityRole="button"
            accessibilityLabel={t('Today\'s specimen: {name}. Open details', { name: specimen.name })}
            style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <ColourFieldCard
              flag={{ asset: specimen.asset }}
              name={specimen.name}
              place={[place?.kind, place?.country].filter(Boolean).join(' · ')}
              number={specimen.nicheRank ? dexNumber({ k: specimen.nicheRank }) : t('Flag of the day')}
              score={specimen.niche}
              percentile={percentile}
              width={width}
            />
          </Pressable>
          {specimen.note ? (
            <Text style={[styles.note, { color: palette.secondaryText }]} numberOfLines={3}>{specimen.note}</Text>
          ) : null}
          <View style={styles.actions}>
            <AddToShelfButton packID={specimen.packID} regionID={specimen.regionID} style={{ flex: 1 }} />
            <GlassIconButton
              icon="share"
              label={t('Share today\'s flag')}
              onPress={() => router.push({ pathname: '/share-flag', params: { packId: specimen.packID, regionId: specimen.regionID } })}
            />
          </View>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}>
        <DailyChallengeCard />
      </View>

      <LeaderboardCard />

      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: palette.text }]} accessibilityRole="header">{t('From your niches')}</Text>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable onPress={() => router.push('/niches')} accessibilityRole="button" hitSlop={10}>
            <Text style={{ fontFamily: Fonts.semibold, color: palette.secondaryText, fontSize: 14 }}>{t('Edit')}</Text>
          </Pressable>
          <Pressable onPress={() => router.navigate('/learn')} accessibilityRole="button" hitSlop={10}>
            <Text style={{ fontFamily: Fonts.bold, color: palette.link, fontSize: 14, textDecorationLine: 'underline' }}>{t('See all')}</Text>
          </Pressable>
        </View>
      </View>
      {feed.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.feed} style={styles.feedScroll}>
          {feed.map((flag) => (
            <FlagCard key={flag.a} flag={flag} width={150} footer="tag" onPress={() => openFlag(flag.p, flag.r)} />
          ))}
        </ScrollView>
      ) : (
        <Caption>{t('Pick some niches to get a few of their flags here every day.')}</Caption>
      )}
    </ScrollView>
  );
}

/** The streak at the top of Today: a flame and the day count. Taps through to You. */
function StreakPill() {
  const palette = usePalette();
  const now = useNow();
  const results = useAppStore((s) => s.results);
  const streak = useMemo(() => streakSummary(results.map((r) => r.date), now), [results, now]);
  const lit = streak.current > 0;
  return (
    // Just shows the streak: the trophy button opens your stats.
    <View
      accessible
      accessibilityLabel={streak.practisedToday ? t.n('{n}-day streak', '{n}-day streak', streak.current) : t.n('{n}-day streak. Play today to keep it', '{n}-day streak. Play today to keep it', streak.current)}
      style={[styles.streakPill, { backgroundColor: lit ? palette.tintFill : palette.card, borderColor: lit ? palette.tintFill : palette.separator }]}>
      <Icon name="flame" size={17} color={lit ? palette.onTint : palette.secondaryText} />
      <Text maxFontSizeMultiplier={1.6} style={{ fontFamily: Fonts.bold, fontSize: 18, color: lit ? palette.onTint : palette.text, fontVariant: ['tabular-nums'] }}>{streak.current}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  card: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  note: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, paddingHorizontal: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  streakPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 1 },
  round: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rowHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 },
  rowTitle: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
  feedScroll: { marginHorizontal: -16 },
  feed: { gap: 10, paddingHorizontal: 16 },
});
