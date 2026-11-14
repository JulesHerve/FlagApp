import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { entryLevel } from '@/data/catalog';
import type { CatalogEntry } from '@/data/types';
import { useIsLocked } from '@/state/hooks';
import { brightFor, Fonts, LEVEL_BRIGHTS, usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { Icon } from './Icon';
import { NicheMeter } from './NicheViews';
import { ProgressBar } from './ui';

/** A pack in a list: opens the pack, or a dimmed row for packs not built yet. */
export function PackRow({ entry, progress }: { entry: CatalogEntry; progress?: number }) {
  const palette = usePalette();
  const isLocked = useIsLocked(entry);
  const content = (
    <View style={[styles.row, { opacity: entry.available ? 1 : 0.55 }]}>
      <View style={[styles.icon, { backgroundColor: entry.countryFlag ? 'transparent' : brightFor(entry.id) }]}>
        {entry.countryFlag ? (
          <FlagImage flag={{ asset: entry.countryFlag }} width={44} height={32} cornerRadius={3} />
        ) : (
          <Icon name="globe" size={20} color="#121316" />
        )}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[styles.title, { color: entry.available ? palette.text : palette.secondaryText }]}>{entry.title}</Text>
        {entry.subtitle ? <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14 }} numberOfLines={2}>{entry.subtitle}</Text> : null}
        {entry.available ? (
          <ProgressBar value={progress ?? 0} color={LEVEL_BRIGHTS[entryLevel(entry)]} height={5} style={{ marginTop: 2 }} />
        ) : (
          <View style={[styles.soon, { backgroundColor: palette.fill }]}>
            <Text style={{ color: palette.secondaryText, fontSize: 12, fontFamily: Fonts.semibold }}>Coming soon</Text>
          </View>
        )}
      </View>
      <View style={styles.trailing}>
        {entry.available && isLocked ? (
          <Icon name="lock" size={16} color={palette.secondaryText} />
        ) : entry.regionCount != null ? (
          <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 12, fontVariant: ['tabular-nums'] }} accessibilityLabel={`${entry.regionCount} flags`}>
            {entry.regionCount}
          </Text>
        ) : null}
        <NicheMeter level={entryLevel(entry)} pipSize={4} />
      </View>
    </View>
  );
  if (!entry.available) return content;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/learn/pack/[id]', params: { id: entry.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${entry.title}${isLocked ? ', locked' : ''}, ${Math.round((progress ?? 0) * 100)} percent learned`}
      style={({ pressed }) => ({ backgroundColor: pressed ? palette.fill : 'transparent' })}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  icon: { width: 44, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontFamily: Fonts.semibold },
  soon: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  trailing: { alignItems: 'flex-end', gap: 6, minWidth: 40 },
});
