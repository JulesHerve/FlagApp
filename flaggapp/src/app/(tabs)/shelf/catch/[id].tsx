import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { LevelTag, Mono } from '@/components/Specimen';
import { EmptyState, Row, Screen, Section, Separator, ValueRow } from '@/components/ui';
import { directoryFlag } from '@/data/locker';
import { dexNumber, levelOf } from '@/lib/locker';
import { NICHE_INFO } from '@/lib/niche';
import { confirmAction } from '@/services/dialogs';
import { deleteCatch, photoURI } from '@/services/locker';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** One spotted flag: the photo, the flag's card, when and where it was spotted. */
export default function CatchScreen() {
  const palette = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const catches = useAppStore((s) => s.catches);
  const item = catches[id];
  const flag = item ? directoryFlag(item.asset) : undefined;
  if (!item || !flag) return <EmptyState icon="shelf" title="Not on your shelf" message="This photo may have been removed." />;

  const level = levelOf(flag);
  const info = NICHE_INFO[level];
  const uri = photoURI(item.photo);
  const others = Object.values(catches)
    .filter((other) => other.asset === item.asset && other.id !== item.id)
    .sort((a, b) => b.caughtAt - a.caughtAt);

  return (
    <Screen>
      <Stack.Screen options={{ title: flag.n }} />
      <View style={[styles.card, { borderColor: palette.ink, backgroundColor: palette.card }]}>
        {uri ? (
          <Image source={{ uri }} style={styles.photo} contentFit="cover" accessibilityLabel={`Your photo of ${flag.n}`} />
        ) : (
          <View style={[styles.photo, styles.noPhoto, { backgroundColor: palette.fill }]}>
            <FlagImage flag={{ asset: flag.a }} width={220} height={140} />
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 13 }}>The photo is on the device that took it.</Text>
          </View>
        )}
        <View style={styles.footer}>
          <FlagImage flag={{ asset: flag.a }} width={60} height={40} />
          <View style={{ flex: 1 }}>
            <Mono>{dexNumber(flag).toUpperCase()}</Mono>
            <Text style={{ color: palette.text, fontSize: 22, fontFamily: Fonts.display }}>{flag.n}</Text>
          </View>
          <LevelTag score={flag.s} />
        </View>
      </View>

      <Section>
        <ValueRow label="Depth" value={`${Math.round(flag.s)} · ${info.title}`} />
        <Separator />
        <ValueRow label="Spotted" value={new Date(item.caughtAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })} />
        {item.place ? (
          <>
            <Separator />
            <ValueRow label="Where" value={item.place} />
          </>
        ) : null}
        <Separator />
        <Row icon="info" title="About this flag" chevron onPress={() => router.push({ pathname: '/region', params: { packId: flag.p, regionId: flag.r } })} />
      </Section>

      {others.length > 0 && (
        <Section header={`Your other photos of this flag (${others.length})`} plain>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {others.map((other) => {
              const otherURI = photoURI(other.photo);
              return (
                <Pressable
                  key={other.id}
                  onPress={() => router.push({ pathname: '/shelf/catch/[id]', params: { id: other.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`Catch from ${new Date(other.caughtAt).toLocaleDateString()}`}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
                  {otherURI ? (
                    <Image source={{ uri: otherURI }} style={styles.thumb} contentFit="cover" accessibilityIgnoresInvertColors />
                  ) : (
                    <View style={[styles.thumb, styles.noPhoto, { backgroundColor: palette.fill }]}>
                      <FlagImage flag={{ asset: flag.a }} width={60} height={40} />
                    </View>
                  )}
                  <Text style={{ color: palette.secondaryText, fontSize: 12, marginTop: 4 }}>{new Date(other.caughtAt).toLocaleDateString()}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Section>
      )}

      <Section>
        <Row
          icon="trash"
          title="Remove from shelf"
          destructive
          onPress={async () => {
            const last = others.length === 0;
            const message = last ? `${flag.n} will leave your shelf.` : 'Your other photos of this flag are kept.';
            if (!(await confirmAction('Remove this photo?', message, 'Remove'))) return;
            deleteCatch(item);
            router.back();
          }}
        />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 3, overflow: 'hidden', marginBottom: 20 },
  photo: { width: '100%', aspectRatio: 3 / 2 },
  noPhoto: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  thumb: { width: 120, height: 80, borderRadius: 10, overflow: 'hidden' },
});
