import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ColourFieldCard } from '@/components/ColourField';
import { TabSwipe } from '@/components/TabSwipe';
import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { ProfileButton, StatsButton } from '@/components/ProfileButton';
import { AddToShelfButton } from '@/components/ShelfButton';
import { Display, Mono } from '@/components/Specimen';
import { DailyChallengeCard } from '@/components/TodayCards';
import { Caption } from '@/components/ui';
import { catalog, dailyFlags } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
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
  const date = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
  const place = specimen ? placeOf(specimen.packTitle) : null;
  const openFlag = (packId: string, regionId: string) => router.push({ pathname: '/region', params: { packId, regionId } });

  const width = Math.min(windowWidth, 700) - 32;
  const percentile = specimen?.nicheRank && catalog.rankedFlags
    ? Math.min(99, Math.max(1, Math.round((specimen.nicheRank / catalog.rankedFlags) * 100)))
    : null;

  return (
    <TabSwipe index={0}>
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
              <Stack.Toolbar.Button icon="trophy" accessibilityLabel="Your streak, achievements and stats" onPress={() => router.push('/you')} />
              <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel="Account & settings" onPress={() => router.push('/you/account')} />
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
              <Display style={{ fontSize: 34, lineHeight: 38 }}>Today</Display>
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
              accessibilityLabel={`Today's specimen: ${specimen.name}. Open details`}
              style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
              <ColourFieldCard
                flag={{ asset: specimen.asset }}
                name={specimen.name}
                place={[place?.kind, place?.country].filter(Boolean).join(' · ')}
                number={specimen.nicheRank ? dexNumber({ k: specimen.nicheRank }) : 'Flag of the day'}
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
              <Pressable
                onPress={() => router.push({ pathname: '/share-flag', params: { packId: specimen.packID, regionId: specimen.regionID } })}
                accessibilityRole="button"
                accessibilityLabel="Share today's flag"
                style={({ pressed }) => [styles.round, { backgroundColor: palette.card, borderColor: palette.separator, opacity: pressed ? 0.6 : 1 }]}>
                <Icon name="share" size={20} color={palette.text} />
              </Pressable>
            </View>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          <DailyChallengeCard />
        </View>

        <View style={styles.rowHeader}>
          <Text style={[styles.rowTitle, { color: palette.text }]} accessibilityRole="header">From your niches</Text>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable onPress={() => router.push('/niches')} accessibilityRole="button" hitSlop={10}>
              <Text style={{ fontFamily: Fonts.semibold, color: palette.secondaryText, fontSize: 14 }}>Edit</Text>
            </Pressable>
            <Pressable onPress={() => router.navigate('/learn')} accessibilityRole="button" hitSlop={10}>
              <Text style={{ fontFamily: Fonts.bold, color: palette.link, fontSize: 14, textDecorationLine: 'underline' }}>See all</Text>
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
          <Caption>Pick some niches to get a few of their flags here every day.</Caption>
        )}
      </ScrollView>
    </TabSwipe>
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
    <Pressable
      onPress={() => router.push('/you')}
      accessibilityRole="button"
      accessibilityLabel={`${streak.current}-day streak${streak.practisedToday ? '' : '. Play today to keep it'}`}
      hitSlop={6}
      style={({ pressed }) => [
        styles.streakPill,
        { backgroundColor: lit ? palette.tintFill : palette.card, borderColor: lit ? palette.tintFill : palette.separator, opacity: pressed ? 0.7 : 1 },
      ]}>
      <Icon name="flame" size={17} color={lit ? palette.onTint : palette.secondaryText} />
      <Text maxFontSizeMultiplier={1.6} style={{ fontFamily: Fonts.bold, fontSize: 18, color: lit ? palette.onTint : palette.text, fontVariant: ['tabular-nums'] }}>{streak.current}</Text>
    </Pressable>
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
