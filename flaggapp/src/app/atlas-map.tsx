import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { MasteryLegend } from '@/components/MasteryLegend';
import { PackMap } from '@/components/PackMap';
import { closeScreen } from '@/components/navigation';
import { CloseButton } from '@/components/SheetButtons';
import { EmptyState } from '@/components/ui';
import { loadPack, showsMap } from '@/data/catalog';
import { t } from '@/i18n';
import { nativeChrome } from '@/lib/nativeChrome';
import { Mastery, MASTERY_COLORS } from '@/lib/srs';
import { usePackMastery } from '@/state/hooks';
import { Fonts, usePalette } from '@/theme';

/**
 * A pack's map, full screen, from the Atlas: drag to move, pinch or use the buttons to zoom,
 * tap a region to see its flag. Full screen so the map's gestures never fight a scrolling page.
 */
export default function AtlasMapScreen() {
  const { packId } = useLocalSearchParams<{ packId: string }>();
  const pack = loadPack(packId);
  const mastery = usePackMastery(packId);
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  if (!pack || !showsMap(pack)) return <EmptyState icon="info" title={t('No map')} message={t('This pack doesn\'t have a map.')} />;

  const counts = { [Mastery.New]: 0, [Mastery.Learning]: 0, [Mastery.Familiar]: 0, [Mastery.Mastered]: 0 } as Record<Mastery, number>;
  for (const region of pack.regions) counts[mastery[region.id] ?? Mastery.New] += 1;

  return (
    // Its own gesture root: this screen is a native full-screen modal, outside the app's root
    // view, and pinch needs the gesture handler to see both fingers.
    <GestureHandlerRootView style={[styles.page, { paddingBottom: insets.bottom }]}>
      <Stack.Screen
        options={nativeChrome ? { title: pack.title } : {
          title: pack.title,
          headerLeft: () => (
            <Pressable onPress={closeScreen} accessibilityRole="button" hitSlop={10}>
              <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 17 }}>{t('Close')}</Text>
            </Pressable>
          ),
        }}
      />
      <CloseButton />
      <PackMap
        pack={pack}
        dark
        style={{ flex: 1 }}
        fill={(region) => MASTERY_COLORS[mastery[region.id] ?? Mastery.New]}
        onTapRegion={(region) => region && router.push({ pathname: '/region', params: { packId: pack.id, regionId: region.id } })}
      />
      <MasteryLegend counts={counts} dark />
      <View style={styles.hint}>
        <Icon name="info" size={13} color="#A39E98" />
        <Text style={styles.hintText}>{t('Drag to move · pinch to zoom · tap a place to see its flag')}</Text>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#141312' },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8 },
  hintText: { fontFamily: Fonts.body, fontSize: 12, color: '#A39E98' },
});
