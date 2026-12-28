import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { FlagFan, FoldAwayButton } from '@/components/FlagFan';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { MasteryLegend } from '@/components/MasteryLegend';
import { PackMap } from '@/components/PackMap';
import { ProfileButton } from '@/components/ProfileButton';
import { Chip, Mono } from '@/components/Specimen';
import { TabTitle } from '@/components/TabTitle';
import { Button, Caption, Separator } from '@/components/ui';
import { catalog, catalogEntry, loadPack, showsMap } from '@/data/catalog';
import { directoryFlag, flagDirectory } from '@/data/directory';
import { fold } from '@/lib/answerMatcher';
import { nativeChrome } from '@/lib/nativeChrome';
import { ATLAS_TIERS, atlasPacks, learnedByPack, packsByLearned, type AtlasTier } from '@/lib/atlas';
import { matchesName, type DirectoryFlag } from '@/lib/directory';
import { placeOf } from '@/lib/specimen';
import { Mastery, MASTERY_COLORS } from '@/lib/srs';
import { usePackMastery } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';
import { KEYBOARD_BAR } from '@/components/KeyboardBar';
import { t } from '@/i18n';

const tiers = atlasPacks(catalog);
const COLUMNS = 3;
const GAP = 10;
const RESULTS = 12;

/** Each tier's places (regions or towns), for searching, with the pack they're shown in. */
const tierPlaces: Record<AtlasTier, { flag: DirectoryFlag; packID: string }[]> = Object.fromEntries(
  ATLAS_TIERS.map(({ id }) => [
    id,
    tiers[id].flatMap((entry) =>
      (flagDirectory.packs[entry.id] ?? [])
        .map((asset) => directoryFlag(asset))
        .filter((flag): flag is DirectoryFlag => flag != null)
        .map((flag) => ({ flag, packID: entry.id })),
    ),
  ]),
) as Record<AtlasTier, { flag: DirectoryFlag; packID: string }[]>;

const countryName = (title: string) => placeOf(title).country ?? title;

/** The Atlas: maps coloured by the flags you've learned, from countries down to towns. */
export default function AtlasScreen() {
  const palette = usePalette();
  const reviews = useAppStore((s) => s.reviews);
  const [tier, setTier] = useState<AtlasTier>('countries');
  const [chosen, setChosen] = useState<Partial<Record<AtlasTier, string>>>({});
  const [query, setQuery] = useState('');
  // Off while a finger is on the map, so dragging and pinching move the map, not the page.
  const [scrollEnabled, setScrollEnabled] = useState(true);

  const learned = learnedByPack(Object.values(reviews));
  const entries = packsByLearned(tiers[tier], learned);
  const packID = chosen[tier] ?? entries[0]?.id;
  const totalLearned = tiers[tier].reduce((sum, entry) => sum + (learned[entry.id] ?? 0), 0);
  const totalFlags = tiers[tier].reduce((sum, entry) => sum + (entry.regionCount ?? 0), 0);

  const needle = tier === 'countries' ? '' : fold(query.trim());
  const packMatches = needle ? entries.filter((entry) => fold(`${entry.title} ${entry.english ?? ''}`).includes(needle)).slice(0, RESULTS) : [];
  const placeMatches = needle ? tierPlaces[tier].filter(({ flag }) => matchesName(flag, needle)).slice(0, RESULTS) : [];
  const choose = (id: string) => {
    setChosen({ ...chosen, [tier]: id });
    setQuery('');
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.page}
      contentInsetAdjustmentBehavior="automatic"
      scrollEnabled={scrollEnabled}
      keyboardShouldPersistTaps="handled">
      {nativeChrome ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel={t('Account & settings')} onPress={() => router.push('/you/account')} />
        </Stack.Toolbar>
      ) : (
        <TabTitle title={t('Atlas')} right={<ProfileButton />} />
      )}
      <View style={styles.depthHeader}>
        <Mono style={{ fontSize: 13 }}>{t('Zoom level')}</Mono>
        <Text style={{ fontFamily: Fonts.semibold, fontSize: 13, color: palette.secondaryText }}>{t('{known} of {total} learned', { known: totalLearned, total: totalFlags })}</Text>
      </View>
      <View style={styles.tierRow}>
        {ATLAS_TIERS.map((item) => (
          <Chip
            key={item.id}
            label={item.title}
            selected={item.id === tier}
            onPress={() => {
              setTier(item.id);
              setQuery('');
            }}
            style={{ flexGrow: 1, justifyContent: 'center' }}
          />
        ))}
      </View>

      {tier !== 'countries' && (
        <View style={[styles.search, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          <Icon name="magnifier" size={16} color={palette.secondaryText} />
          <TextInput inputAccessoryViewID={KEYBOARD_BAR}
            value={query}
            onChangeText={setQuery}
            placeholder={tier === 'cities' ? t('Search a country or town') : t('Search a country or region')}
            placeholderTextColor={palette.secondaryText}
            style={[styles.searchInput, { color: palette.text }]}
            clearButtonMode="while-editing"
            autoCorrect={false}
            accessibilityLabel={tier === 'cities' ? t('Search a country or town') : t('Search a country or region')}
          />
        </View>
      )}

      {needle ? (
        <View style={[styles.results, { backgroundColor: palette.card }]}>
          {packMatches.length === 0 && placeMatches.length === 0 && (
            <Caption style={{ padding: 16 }}>{t('Nothing matches “{query}” at this zoom level.', { query: query.trim() })}</Caption>
          )}
          {packMatches.map((entry, i) => (
            <View key={entry.id}>
              {i > 0 && <Separator />}
              <Pressable onPress={() => choose(entry.id)} accessibilityRole="button" style={({ pressed }) => [styles.result, { opacity: pressed ? 0.6 : 1 }]}>
                {entry.countryFlag ? <FlagImage flag={{ asset: entry.countryFlag }} width={36} height={24} cornerRadius={2} /> : <Icon name="globe" size={22} color={palette.secondaryText} />}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resultName, { color: palette.text }]}>{countryName(entry.title)}</Text>
                  <Text style={[styles.resultSub, { color: palette.secondaryText }]}>{t('{title} · show the map', { title: entry.title })}</Text>
                </View>
              </Pressable>
            </View>
          ))}
          {placeMatches.map(({ flag, packID }, i) => (
            <View key={`${packID}/${flag.a}`}>
              {(i > 0 || packMatches.length > 0) && <Separator />}
              <Pressable
                onPress={() => {
                  choose(packID);
                  router.push({ pathname: '/region', params: { packId: flag.p, regionId: flag.r } });
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.result, { opacity: pressed ? 0.6 : 1 }]}>
                <FlagImage flag={{ asset: flag.a }} width={36} height={24} cornerRadius={2} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resultName, { color: palette.text }]}>{flag.n}</Text>
                  <Text style={[styles.resultSub, { color: palette.secondaryText }]}>{catalogEntry(packID)?.title}</Text>
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <>
          {entries.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.packChips} style={styles.packScroll}>
              {entries.map((entry) => {
                const count = learned[entry.id] ?? 0;
                const label = tier === 'countries' ? entry.title : countryName(entry.title);
                return <Chip key={entry.id} label={`${label}${count ? ` · ${count}` : ''}`} selected={entry.id === packID} onPress={() => choose(entry.id)} />;
              })}
            </ScrollView>
          )}
          {packID ? <PackAtlas key={packID} packID={packID} onTouchingMap={(touching) => setScrollEnabled(!touching)} /> : <Caption>{t('No maps at this level yet.')}</Caption>}
        </>
      )}
    </ScrollView>
  );
}

/** One pack's map, coloured by mastery, and the flags you've learned in it. */
function PackAtlas({ packID, onTouchingMap }: { packID: string; onTouchingMap: (touching: boolean) => void }) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const pack = loadPack(packID);
  const mastery = usePackMastery(packID);
  const [expanded, setExpanded] = useState(false);
  if (!pack) return null;

  const counts = { [Mastery.New]: 0, [Mastery.Learning]: 0, [Mastery.Familiar]: 0, [Mastery.Mastered]: 0 } as Record<Mastery, number>;
  for (const region of pack.regions) counts[mastery[region.id] ?? Mastery.New] += 1;
  const learnedRegions = pack.regions.filter((region) => (mastery[region.id] ?? Mastery.New) >= Mastery.Familiar);
  // Rounded down (and a point spare) so three always fit: an exact fit can wrap to two on iOS.
  const tileWidth = Math.floor((Math.min(width, 700) - 64 - GAP * (COLUMNS - 1)) / COLUMNS) - 1;
  const openRegion = (regionId: string) => router.push({ pathname: '/region', params: { packId: pack.id, regionId } });

  return (
    <View style={{ gap: 14 }}>
      <View style={[styles.mapCard, { backgroundColor: '#141312' }]}>
        <View style={styles.mapHeader}>
          <Text style={[styles.packTitle, { color: '#FFFFFF' }]} numberOfLines={1}>{pack.title}</Text>
          <View style={styles.learnedRow}>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: 13, color: '#D6D2CC' }}>{t('{known} / {total} learned', { known: learnedRegions.length, total: pack.regions.length })}</Text>
            <View style={styles.darkTrack}>
              <View style={{ width: `${pack.regions.length ? (learnedRegions.length / pack.regions.length) * 100 : 0}%`, height: '100%', backgroundColor: '#FFD21E', borderRadius: 3 }} />
            </View>
          </View>
        </View>
        {showsMap(pack) && (
          // Drag, pinch and tap right here; the page holds still while a finger is on the map.
          // The corner button opens it full screen.
          <View>
            <PackMap
              pack={pack}
              dark
              style={{ height: 320, marginTop: 10 }}
              fill={(region) => MASTERY_COLORS[mastery[region.id] ?? Mastery.New]}
              onTapRegion={(region) => region && openRegion(region.id)}
              onTouchingChange={onTouchingMap}
            />
            <Pressable
              onPress={() => router.push({ pathname: '/atlas-map', params: { packId: pack.id } })}
              accessibilityRole="button"
              accessibilityLabel={t('Open the {title} map full screen', { title: pack.title })}
              hitSlop={8}
              style={({ pressed }) => [styles.openMap, { opacity: pressed ? 0.7 : 1 }]}>
              <Icon name="expand" size={15} color="#141312" />
            </Pressable>
          </View>
        )}
        <MasteryLegend counts={counts} dark />
        {showsMap(pack) && (
          <Pressable
            onPress={() => router.push({ pathname: '/share', params: { packId: pack.id } })}
            accessibilityRole="button"
            accessibilityLabel={t('Share your {title} map', { title: pack.title })}
            hitSlop={6}
            style={({ pressed }) => [styles.shareMap, { opacity: pressed ? 0.6 : 1 }]}>
            <Icon name="share" size={15} color="#FFFFFF" />
            <Text style={{ fontFamily: Fonts.semibold, fontSize: 14, color: '#FFFFFF' }}>{t('Share map')}</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.learnedHeader}>
        <Text style={[styles.heading, { color: palette.text }]}>{t('Flags you know')}</Text>
        <Mono style={{ fontSize: 13 }}>{t.n('{n} flag', '{n} flags', learnedRegions.length)}</Mono>
      </View>
      {learnedRegions.length === 0 ? (
        <Caption>{t('None yet. Flags show up here once you know them (after a few right answers).')}</Caption>
      ) : !expanded ? (
        <View style={[styles.known, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          <FlagFan
            assets={learnedRegions.flatMap((region) => (region.flag.asset ? [region.flag.asset] : []))}
            names={learnedRegions.map((region) => region.name)}
            noun={t('flags you know')}
            onUnfold={() => setExpanded(true)}
          />
        </View>
      ) : (
        <View style={[styles.known, { backgroundColor: palette.card, borderColor: palette.separator, gap: 14 }]}>
        <View style={styles.grid}>
          {learnedRegions.map((region) => (
            <Pressable
              key={region.id}
              onPress={() => openRegion(region.id)}
              accessibilityRole="button"
              accessibilityLabel={region.name}
              style={({ pressed }) => [{ width: tileWidth, opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.tile, { height: tileWidth * 0.75, backgroundColor: palette.background }]}>
                <FlagImage flag={region.flag} width={tileWidth - 18} height={tileWidth * 0.75 - 18} cornerRadius={0} mat={2} />
              </View>
              <Text style={[styles.tileName, { color: palette.text }]} numberOfLines={1}>{region.name}</Text>
            </Pressable>
          ))}
        </View>
        <FoldAwayButton onPress={() => setExpanded(false)} />
        </View>
      )}
      <Button title={t('Learn {title}', { title: pack.title })} icon="learn" kind="bordered" onPress={() => router.push({ pathname: '/learn/pack/[id]', params: { id: pack.id } })} />
    </View>
  );
}

const styles = StyleSheet.create({
  openMap: {
    position: 'absolute', left: 8, top: 18, width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#FFD21E', alignItems: 'center', justifyContent: 'center',
  },
  shareMap: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 12 },
  page: { padding: 16, paddingBottom: 48, gap: 12 },
  depthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tierRow: { flexDirection: 'row', gap: 8 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: Fonts.body, fontSize: 16, paddingVertical: 11 },
  results: { borderRadius: 18, overflow: 'hidden' },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
  resultName: { fontFamily: Fonts.semibold, fontSize: 15 },
  resultSub: { fontFamily: Fonts.body, fontSize: 12 },
  packScroll: { marginHorizontal: -16 },
  packChips: { gap: 8, paddingHorizontal: 16 },
  mapCard: { borderRadius: 20, overflow: 'hidden', paddingTop: 16 },
  mapHeader: { paddingHorizontal: 16, gap: 6 },
  learnedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  darkTrack: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#3A3835', overflow: 'hidden' },
  packTitle: { fontFamily: Fonts.bold, fontSize: 20, letterSpacing: -0.3 },
  learnedHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  heading: { flexShrink: 1, fontFamily: Fonts.bold, fontSize: 24, letterSpacing: -0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  known: { borderRadius: 20, padding: 16, borderWidth: 1 },
  tile: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileName: { fontFamily: Fonts.semibold, fontSize: 12, marginTop: 6, marginLeft: 2 },
});
