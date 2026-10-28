import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { LevelTag } from '@/components/Specimen';
import { Button, ToggleRow } from '@/components/ui';
import { directoryFlag, flagDirectory, flagSignatures } from '@/data/locker';
import { dexNumber, levelOf, rankMatches, searchDirectory, type DirectoryFlag, type Match } from '@/lib/locker';
import { NICHE_INFO } from '@/lib/niche';
import { showMessage } from '@/services/dialogs';
import { currentPlace, PermissionError, photoSignature, pickPhoto, saveCatch, type PhotoSource } from '@/services/locker';
import { useLaunch } from '@/state/launch';
import { Fonts, usePalette } from '@/theme';

type Step =
  | { kind: 'start' }
  | { kind: 'reading'; photo: string }
  | { kind: 'choose'; photo: string; matches: Match[] }
  | { kind: 'confirm'; photo: string; flag: DirectoryFlag }
  | { kind: 'saving'; photo: string; flag: DirectoryFlag }
  | { kind: 'caught'; photo: string; flag: DirectoryFlag; catchID: string; isNew: boolean };

/**
 * Spot a flag: photograph it (or pick a photo), say which flag it is (with suggestions from
 * the photo's colours), and put it on the Shelf. Opened from a flag's page (`asset`), with a
 * photo the Spot tab already took (`from=spot`, the photo in useLaunch), or to take one
 * (`source`).
 */
export default function CatchFlagScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ source?: PhotoSource; asset?: string; from?: 'spot' }>();
  // Opened from a flag's page: the flag is already known.
  const known = params.asset ? directoryFlag(params.asset) : undefined;
  const [step, setStep] = useState<Step>({ kind: 'start' });
  const [query, setQuery] = useState('');
  const [addPlace, setAddPlace] = useState(false);
  const autoStarted = useRef(false);

  const start = async (source: PhotoSource) => {
    try {
      const photo = await pickPhoto(source);
      if (!photo) return;
      if (known) {
        setStep({ kind: 'confirm', photo, flag: known });
        return;
      }
      await choose(photo);
    } catch (error) {
      showMessage(error instanceof PermissionError ? 'Camera access needed' : 'Something went wrong',
        error instanceof Error ? error.message : String(error));
    }
  };

  const choose = async (photo: string) => {
    setStep({ kind: 'reading', photo });
    const signature = await photoSignature(photo).catch(() => null);
    setStep({ kind: 'choose', photo, matches: signature ? rankMatches(signature, flagDirectory, flagSignatures, 12) : [] });
  };

  // Opened with the Spot tab's photo or a source: go straight to it, once.
  const autoStart = useEffectEvent((fromSpot: boolean, source: PhotoSource | undefined) => {
    const photo = fromSpot ? useLaunch.getState().photo : null;
    if (photo) void choose(photo);
    else if (source) void start(source);
  });
  useEffect(() => {
    if (autoStarted.current || !(params.from || params.source)) return;
    autoStarted.current = true;
    autoStart(params.from === 'spot', params.source);
  }, [params.from, params.source]);

  const confirm = async (photo: string, flag: DirectoryFlag) => {
    setStep({ kind: 'saving', photo, flag });
    try {
      const place = addPlace ? await currentPlace() : null;
      const { item, isNew } = await saveCatch(flag, photo, place);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setStep({ kind: 'caught', photo, flag, catchID: item.id, isNew });
    } catch (error) {
      setStep({ kind: 'confirm', photo, flag });
      showMessage('Couldn’t save the catch', error instanceof Error ? error.message : String(error));
    }
  };

  const header = (
    <Stack.Screen
      options={{
        title: 'Spot a flag',
        headerLeft: () => (
          <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={10}>
            <Text style={{ color: palette.tint, fontFamily: Fonts.semibold, fontSize: 17 }}>{step.kind === 'caught' ? 'Done' : 'Cancel'}</Text>
          </Pressable>
        ),
      }}
    />
  );

  if (step.kind === 'start') {
    return (
      <ScrollView contentContainerStyle={styles.page} style={{ backgroundColor: palette.background }}>
        {header}
        <View style={styles.center}>
          <Icon name="camera" size={56} color={palette.tint} />
          <Text style={[styles.title, { color: palette.text }]}>{known ? `Spotted ${known.n}?` : 'Spotted a flag?'}</Text>
          <Text style={[styles.body, { color: palette.secondaryText }]}>
            Take a photo of a flag you find in the wild and put it on your shelf. Crop the photo to just the flag:
            the app compares its colours with every flag it knows to suggest which one it is.
          </Text>
        </View>
        <Button title="Take a photo" icon="camera" onPress={() => void start('camera')} />
        <Button title="Choose from photos" icon="photo" kind="bordered" onPress={() => void start('library')} />
      </ScrollView>
    );
  }

  if (step.kind === 'reading' || step.kind === 'saving') {
    return (
      <View style={[styles.center, { flex: 1, backgroundColor: palette.background }]}>
        {header}
        <PhotoPreview uri={step.photo} />
        <ActivityIndicator style={{ marginTop: 20 }} />
        <Text style={{ color: palette.secondaryText }}>{step.kind === 'reading' ? 'Reading the colours…' : 'Adding to your shelf…'}</Text>
      </View>
    );
  }

  if (step.kind === 'choose') {
    const results = query.trim() ? searchDirectory(flagDirectory, query) : step.matches.map((match) => match.flag);
    return (
      <ScrollView contentContainerStyle={styles.page} style={{ backgroundColor: palette.background }} keyboardShouldPersistTaps="handled">
        {header}
        <PhotoPreview uri={step.photo} />
        <Text style={[styles.subtitle, { color: palette.text }]}>Which flag is it?</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search all flags"
          placeholderTextColor={palette.secondaryText}
          autoCorrect={false}
          style={[styles.search, { backgroundColor: palette.fill, color: palette.text }]}
          accessibilityLabel="Search all flags"
        />
        <Text style={{ color: palette.secondaryText, fontSize: 13 }}>
          {query.trim()
            ? `${results.length === 30 ? '30+' : results.length} matching name${results.length === 1 ? '' : 's'}`
            : results.length > 0
              ? 'Closest colour matches. Not there? Search by name.'
              : 'Couldn’t read the colours. Search by name instead.'}
        </Text>
        <View style={styles.grid}>
          {results.map((flag) => (
            <Pressable
              key={flag.a}
              onPress={() => setStep({ kind: 'confirm', photo: step.photo, flag })}
              accessibilityRole="button"
              accessibilityLabel={flag.n}
              style={({ pressed }) => [styles.choice, { backgroundColor: palette.card, opacity: pressed ? 0.6 : 1 }]}>
              <FlagImage flag={{ asset: flag.a }} width={92} height={60} />
              <Text style={{ color: palette.text, fontSize: 12, textAlign: 'center' }} numberOfLines={2}>{flag.n}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    );
  }

  const flag = step.flag;
  const level = levelOf(flag);
  const info = NICHE_INFO[level];

  if (step.kind === 'confirm') {
    return (
      <ScrollView contentContainerStyle={styles.page} style={{ backgroundColor: palette.background }}>
        {header}
        <PhotoPreview uri={step.photo} />
        <View style={[styles.cardRow, { backgroundColor: palette.card }]}>
          <FlagImage flag={{ asset: flag.a }} width={96} height={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 11 }}>{dexNumber(flag).toUpperCase()}</Text>
            <Text style={{ color: palette.text, fontSize: 22, fontFamily: Fonts.display }}>{flag.n}</Text>
            <LevelTag score={flag.s} />
          </View>
        </View>
        <View style={{ backgroundColor: palette.card, borderRadius: 12 }}>
          <ToggleRow title="Add where I found it" subtitle="Saves the town and country with the catch, on this phone only." value={addPlace} onValueChange={setAddPlace} />
        </View>
        <Button title="Add to shelf" icon="plus" onPress={() => void confirm(step.photo, flag)} />
        {!known && (
          <Button title="Not this flag" kind="plain" onPress={() => setStep({ kind: 'choose', photo: step.photo, matches: [] })} />
        )}
      </ScrollView>
    );
  }

  // Caught!
  return (
    <ScrollView contentContainerStyle={[styles.page, styles.center]} style={{ backgroundColor: palette.background }}>
      {header}
      <Text style={[styles.gotcha, { color: palette.tint }]}>{step.isNew ? 'Gotcha!' : 'Spotted again!'}</Text>
      <View style={[styles.caughtCard, { borderColor: palette.ink, backgroundColor: palette.card }]}>
        <Image source={{ uri: step.photo }} style={styles.caughtPhoto} contentFit="cover" accessibilityIgnoresInvertColors />
        <View style={styles.caughtFooter}>
          <FlagImage flag={{ asset: flag.a }} width={48} height={32} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 11 }}>{dexNumber(flag).toUpperCase()}</Text>
            <Text style={{ color: palette.text, fontSize: 18, fontFamily: Fonts.displayBold }}>{flag.n}</Text>
          </View>
          <LevelTag score={flag.s} size="small" />
        </View>
      </View>
      <Text style={[styles.body, { color: palette.secondaryText }]}>
        {step.isNew ? `A new ${info.title} flag for your shelf.` : 'Another photo of a flag already on your shelf.'}
      </Text>
      <Button title="Spot another" icon="camera" onPress={() => { setQuery(''); setStep({ kind: 'start' }); }} style={{ alignSelf: 'stretch' }} />
      <Button
        title="See it on your shelf"
        kind="bordered"
        onPress={() => {
          // Close every modal (this one may sit on a flag's page), then open the catch on the Shelf tab.
          router.dismissAll();
          router.navigate({ pathname: '/shelf/catch/[id]', params: { id: step.catchID } });
        }}
        style={{ alignSelf: 'stretch' }}
      />
    </ScrollView>
  );
}

function PhotoPreview({ uri }: { uri: string }) {
  return <Image source={{ uri }} style={styles.preview} contentFit="cover" accessibilityLabel="Your photo" />;
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 48 },
  center: { alignItems: 'center', gap: 10 },
  title: { fontFamily: Fonts.display, fontSize: 28, textAlign: 'center' },
  subtitle: { fontFamily: Fonts.displayBold, fontSize: 20 },
  body: { fontFamily: Fonts.body, fontSize: 15, textAlign: 'center' },
  preview: { width: '100%', aspectRatio: 3 / 2, borderRadius: 14 },
  search: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 17 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  choice: { width: '31%', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 12 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 14 },
  gotcha: { fontFamily: Fonts.display, fontSize: 44, marginTop: 12 },
  caughtCard: { alignSelf: 'stretch', borderRadius: 18, borderWidth: 3, overflow: 'hidden' },
  caughtPhoto: { width: '100%', aspectRatio: 3 / 2 },
  caughtFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
});
