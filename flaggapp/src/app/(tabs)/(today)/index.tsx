import { router } from 'expo-router';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlagCard } from '@/components/FlagCard';
import { Icon } from '@/components/Icon';
import { ProfileButton } from '@/components/ProfileButton';
import { AddToShelfButton } from '@/components/ShelfButton';
import { DepthTag, Display, LevelTag, Mono, SpecimenCard } from '@/components/Specimen';
import { DailyChallengeCard } from '@/components/TodayCards';
import { Caption } from '@/components/ui';
import { catalog, dailyFlags } from '@/data/catalog';
import { flagDirectory } from '@/data/directory';
import { flagOfTheDay } from '@/lib/daily';
import { dexNumber } from '@/lib/directory';
import { nicheFeed, nichePacks } from '@/lib/niches';
import { placeOf } from '@/lib/specimen';
import { dayNumber } from '@/lib/random';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

const packsByNiche = nichePacks(catalog);

/** Today: the flag of the day as a specimen, the daily challenge, and picks from your niches. */
export default function TodayScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const niches = useAppStore((s) => s.niches) ?? [];
  const specimen = flagOfTheDay(now, dailyFlags);
  const feed = nicheFeed(niches, packsByNiche, flagDirectory, dayNumber(now));
  const date = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
  const place = specimen ? placeOf(specimen.packTitle) : null;
  const openFlag = (packId: string, regionId: string) => router.push({ pathname: '/region', params: { packId, regionId } });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={[styles.page, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Mono>{date.toUpperCase()}</Mono>
          <Display>Today’s{'\n'}specimen</Display>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 14 }}>
          <ProfileButton />
          {specimen?.niche != null && <DepthTag label={`Depth ${Math.round(specimen.niche)}`} />}
        </View>
      </View>

      {specimen && (
        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <Pressable
            onPress={() => openFlag(specimen.packID, specimen.regionID)}
            accessibilityRole="button"
            accessibilityLabel={`Today's specimen: ${specimen.name}. Open details`}>
            <SpecimenCard
              asset={specimen.asset}
              number={specimen.nicheRank ? dexNumber({ k: specimen.nicheRank }) : undefined}
              tag={specimen.niche != null ? <LevelTag score={specimen.niche} /> : undefined}
              height={190}
            />
          </Pressable>
          <View style={styles.cardText}>
            <Text style={[styles.name, { color: palette.text }]}>{specimen.name}</Text>
            <Text style={[styles.note, { color: palette.secondaryText }]}>
              {[place?.kind, place?.country].filter(Boolean).join(' · ')}
            </Text>
            {specimen.note ? (
              <Text style={[styles.note, { color: palette.text }]} numberOfLines={3}>{specimen.note}</Text>
            ) : null}
          </View>
          <View style={styles.actions}>
            <AddToShelfButton packID={specimen.packID} regionID={specimen.regionID} style={{ flex: 1 }} />
            <Pressable
              onPress={() => void Share.share({ message: `Today's flag on Niche Standard: ${specimen.name}. Do you know it?` }).catch(() => {})}
              accessibilityRole="button"
              accessibilityLabel="Share today's flag"
              style={({ pressed }) => [styles.round, { borderColor: palette.separator, opacity: pressed ? 0.6 : 1 }]}>
              <Icon name="share" size={20} color={palette.text} />
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: palette.text }]} accessibilityRole="header">From your niches</Text>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable onPress={() => router.push('/niches')} accessibilityRole="button" hitSlop={10}>
            <Text style={{ fontFamily: Fonts.semibold, color: palette.secondaryText, fontSize: 14 }}>Edit</Text>
          </Pressable>
          <Pressable onPress={() => router.navigate('/learn')} accessibilityRole="button" hitSlop={10}>
            <Text style={{ fontFamily: Fonts.semibold, color: palette.tint, fontSize: 14 }}>See all</Text>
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

      <View style={[styles.card, { backgroundColor: palette.card, padding: 0 }]}>
        <DailyChallengeCard />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingBottom: 48, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  card: { borderRadius: 24, padding: 8, overflow: 'hidden' },
  cardText: { paddingHorizontal: 10, paddingTop: 14, gap: 4 },
  name: { fontFamily: Fonts.display, fontSize: 28, letterSpacing: -0.6 },
  note: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 },
  round: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rowHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 },
  rowTitle: { fontFamily: Fonts.displayBold, fontSize: 20 },
  feedScroll: { marginHorizontal: -16 },
  feed: { gap: 10, paddingHorizontal: 16 },
});
