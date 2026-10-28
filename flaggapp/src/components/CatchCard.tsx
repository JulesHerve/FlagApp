import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { directoryFlag } from '@/data/locker';
import { dexNumber, rarityOf, type Catch } from '@/lib/locker';
import { NICHE_INFO } from '@/lib/niche';
import { photoURI } from '@/services/locker';
import { usePalette } from '@/theme';

import { FlagImage } from './FlagImage';
import { RarityBadge } from './NicheViews';

/** A catch as a trading card: the photo, the flag, its number and rarity. */
export function CatchCard({ item, onPress, width = 150 }: { item: Catch; onPress: () => void; width?: number }) {
  const palette = usePalette();
  const flag = directoryFlag(item.asset);
  if (!flag) return null;
  const level = rarityOf(flag);
  const uri = photoURI(item.photo);
  const photoHeight = width * 0.75;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${flag.n}, ${dexNumber(flag)}`}
      style={({ pressed }) => [styles.card, { width, backgroundColor: palette.card, borderColor: NICHE_INFO[level].color, opacity: pressed ? 0.7 : 1 }]}>
      <View style={{ height: photoHeight, backgroundColor: palette.fill }}>
        {uri ? (
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" accessibilityIgnoresInvertColors />
        ) : (
          <View style={styles.noPhoto}>
            <FlagImage flag={{ asset: flag.a }} width={width * 0.7} height={photoHeight * 0.7} />
          </View>
        )}
        <View style={styles.badge}>
          <RarityBadge level={level} compact />
        </View>
      </View>
      <View style={styles.footer}>
        <FlagImage flag={{ asset: flag.a }} width={30} height={20} cornerRadius={2} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: palette.secondaryText, fontSize: 10, fontVariant: ['tabular-nums'] }}>{dexNumber(flag)}</Text>
          <Text style={{ color: palette.text, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{flag.n}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 2, overflow: 'hidden' },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 6, left: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
});
