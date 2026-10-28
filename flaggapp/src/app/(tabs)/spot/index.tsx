import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View, type LayoutRectangle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { placeLine } from '@/components/FlagCard';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { DepthBar, DepthTag, Mono } from '@/components/Specimen';
import { Button } from '@/components/ui';
import { flagDirectory, flagSignatures } from '@/data/locker';
import { levelOf, rankMatches, type Match } from '@/lib/locker';
import { NICHE_INFO } from '@/lib/niche';
import { viewfinderCrop } from '@/lib/viewfinder';
import { showMessage } from '@/services/dialogs';
import { cropPhoto, photoSignature, pickPhoto, saveCatch } from '@/services/locker';
import { useLaunch } from '@/state/launch';
import { Fonts, Tinctures } from '@/theme';

type Result =
  | { kind: 'reading'; photo: string }
  | { kind: 'match'; photo: string; matches: Match[] }
  | { kind: 'saving'; photo: string; matches: Match[] }
  | { kind: 'caught'; photo: string; match: Match; catchID: string; isNew: boolean };

/** The viewfinder: 3:2 like most flags, most of the screen's width. */
const FRAME_WIDTH = 0.82;

/** Spot: point the camera at a flag, and put it on your shelf. */
export default function SpotScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [layout, setLayout] = useState<LayoutRectangle | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const frame = layout
    ? (() => {
        const width = layout.width * FRAME_WIDTH;
        const height = width / 1.5;
        return { x: (layout.width - width) / 2, y: (layout.height - height) / 2 - 40, width, height };
      })()
    : null;

  const identify = async (photo: string) => {
    setResult({ kind: 'reading', photo });
    const signature = await photoSignature(photo).catch(() => null);
    const matches = signature ? rankMatches(signature, flagDirectory, flagSignatures, 12) : [];
    if (matches.length === 0) {
      setResult(null);
      useLaunch.setState({ photo });
      router.push({ pathname: '/catch-flag', params: { from: 'spot' } });
      return;
    }
    setResult({ kind: 'match', photo, matches });
  };

  const shoot = async () => {
    if (!camera.current || !layout || !frame) return;
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const picture = await camera.current.takePictureAsync({ quality: 0.85 });
      const cropped = await cropPhoto(picture.uri, viewfinderCrop(layout, frame, picture));
      await identify(cropped);
    } catch (error) {
      setResult(null);
      showMessage('Couldn’t take the photo', error instanceof Error ? error.message : String(error));
    }
  };

  const fromLibrary = async () => {
    try {
      const photo = await pickPhoto('library');
      if (photo) await identify(photo);
    } catch (error) {
      showMessage('Couldn’t open your photos', error instanceof Error ? error.message : String(error));
    }
  };

  const add = async (photo: string, matches: Match[]) => {
    const match = matches[0];
    setResult({ kind: 'saving', photo, matches });
    try {
      const { item, isNew } = await saveCatch(match.flag, photo, null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setResult({ kind: 'caught', photo, match, catchID: item.id, isNew });
    } catch (error) {
      setResult({ kind: 'match', photo, matches });
      showMessage('Couldn’t save it', error instanceof Error ? error.message : String(error));
    }
  };

  if (!permission) return <View style={styles.screen} />;

  if (!permission.granted) {
    return (
      <View style={[styles.screen, styles.center, { paddingTop: insets.top }]}>
        <Icon name="viewfinder" size={52} color={Tinctures.argent} />
        <Text style={styles.permissionTitle}>Spot flags in the wild</Text>
        <Text style={styles.permissionBody}>
          Point your camera at a flag on a building, a boat or a festival stand, and put it on your shelf.
        </Text>
        <Button
          title={permission.canAskAgain ? 'Allow camera' : 'Open Settings'}
          icon="camera"
          onPress={() => (permission.canAskAgain ? void requestPermission() : void Linking.openSettings())}
          style={{ alignSelf: 'stretch' }}
        />
        <Button title="Choose from photos" icon="photo" kind="plain" color={Tinctures.argent} onPress={() => void fromLibrary()} />
      </View>
    );
  }

  const frozen = result?.photo;
  const best = result?.kind === 'match' || result?.kind === 'saving' ? result.matches[0] : result?.kind === 'caught' ? result.match : null;

  return (
    <View style={styles.screen}>
      <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} active={focused && !frozen} animateShutter={false} />
      {/* Measures the camera area; a view of its own, so it reports its size when it first mounts. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(event) => setLayout(event.nativeEvent.layout)} />

      {frame && (
        <>
          {/* Dim everything outside the viewfinder. */}
          <View style={[styles.shade, { top: 0, left: 0, right: 0, height: frame.y }]} />
          <View style={[styles.shade, { top: frame.y + frame.height, left: 0, right: 0, bottom: 0 }]} />
          <View style={[styles.shade, { top: frame.y, left: 0, width: frame.x, height: frame.height }]} />
          <View style={[styles.shade, { top: frame.y, right: 0, width: frame.x, height: frame.height }]} />
          {frozen && <Image source={{ uri: frozen }} style={[styles.frozen, { left: frame.x, top: frame.y, width: frame.width, height: frame.height }]} contentFit="cover" />}
          <Corners frame={frame} />
          {best && (
            <DepthTag
              label={best.flag.n}
              background={Tinctures.gules}
              color="#FFFFFF"
              style={{ position: 'absolute', left: frame.x, top: frame.y - 34 }}
            />
          )}
          {!result && (
            <Text style={[styles.hint, { top: frame.y + frame.height + 14 }]}>Fit the flag inside the frame</Text>
          )}
        </>
      )}

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <RoundButton icon="photo" label="Choose from photos" onPress={() => void fromLibrary()} />
        <Mono style={styles.title}>SPOT</Mono>
        <RoundButton icon={torch ? 'flash' : 'flashOff'} label={torch ? 'Turn torch off' : 'Turn torch on'} onPress={() => setTorch(!torch)} />
      </View>

      {!result && (
        <View style={[styles.shutterArea, { bottom: insets.bottom + 74 }]}>
          <Pressable onPress={() => void shoot()} accessibilityRole="button" accessibilityLabel="Take photo" style={({ pressed }) => [styles.shutter, { opacity: pressed ? 0.7 : 1 }]}>
            <View style={styles.shutterInner} />
          </Pressable>
        </View>
      )}

      {result?.kind === 'reading' && (
        <View style={[styles.sheet, styles.center, { bottom: insets.bottom + 64 }]}>
          <ActivityIndicator color={Tinctures.sable} />
          <Text style={styles.sheetBody}>Reading the colours…</Text>
        </View>
      )}

      {(result?.kind === 'match' || result?.kind === 'saving') && best && (
        <View style={[styles.sheet, { bottom: insets.bottom + 64 }]}>
          <View style={styles.sheetRow}>
            <FlagImage flag={{ asset: best.flag.a }} width={72} height={48} />
            <View style={{ flex: 1 }}>
              <Mono bold style={{ color: Tinctures.gules, fontSize: 10 }}>SPOTTED?</Mono>
              <Text style={styles.sheetName} numberOfLines={1}>{best.flag.n}</Text>
              <Text style={styles.sheetBody} numberOfLines={1}>{placeLine(best.flag)}</Text>
            </View>
            <Pressable onPress={() => setResult(null)} accessibilityRole="button" accessibilityLabel="Retake" hitSlop={10}>
              <Icon name="xmark" size={16} color="#5F626A" />
            </Pressable>
          </View>
          <View style={styles.depthRow}>
            <DepthBar level={levelOf(best.flag)} color={Tinctures.sable} style={{ flex: 1 }} />
            <Mono style={{ color: Tinctures.sable, fontSize: 10 }}>{`${Math.round(best.flag.s)} · ${NICHE_INFO[levelOf(best.flag)].title.toUpperCase()}`}</Mono>
          </View>
          <View style={styles.sheetButtons}>
            <Button title="Add to shelf" icon="plus" busy={result.kind === 'saving'} onPress={() => void add(result.photo, result.matches)} style={{ flex: 1.4 }} />
            <Button
              title="Not it"
              kind="bordered"
              color={Tinctures.sable}
              disabled={result.kind === 'saving'}
              onPress={() => {
                useLaunch.setState({ photo: result.photo });
                setResult(null);
                router.push({ pathname: '/catch-flag', params: { from: 'spot' } });
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      )}

      {result?.kind === 'caught' && (
        <View style={[styles.sheet, { bottom: insets.bottom + 64 }]}>
          <View style={styles.sheetRow}>
            <FlagImage flag={{ asset: result.match.flag.a }} width={72} height={48} />
            <View style={{ flex: 1 }}>
              <Mono bold style={{ color: Tinctures.gules, fontSize: 10 }}>{result.isNew ? 'NEW ON YOUR SHELF' : 'SPOTTED AGAIN'}</Mono>
              <Text style={styles.sheetName} numberOfLines={1}>{result.isNew ? 'Gotcha!' : result.match.flag.n}</Text>
              <Text style={styles.sheetBody} numberOfLines={1}>{result.match.flag.n} · {placeLine(result.match.flag)}</Text>
            </View>
          </View>
          <View style={styles.sheetButtons}>
            <Button
              title="See it on your shelf"
              onPress={() => {
                const id = result.catchID;
                setResult(null);
                router.navigate({ pathname: '/shelf/catch/[id]', params: { id } });
              }}
              style={{ flex: 1.4 }}
            />
            <Button title="Spot another" kind="bordered" color={Tinctures.sable} onPress={() => setResult(null)} style={{ flex: 1 }} />
          </View>
        </View>
      )}
    </View>
  );
}

function Corners({ frame }: { frame: { x: number; y: number; width: number; height: number } }) {
  const size = 28;
  const corner = (style: object) => <View style={[styles.corner, { width: size, height: size }, style]} />;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: frame.x - 6, top: frame.y - 6, width: frame.width + 12, height: frame.height + 12 }}>
      {corner({ top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 14 })}
      {corner({ top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 14 })}
      {corner({ bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 14 })}
      {corner({ bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 14 })}
    </View>
  );
}

function RoundButton({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => [styles.round, { opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={icon} size={17} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Tinctures.sable },
  center: { alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 },
  permissionTitle: { fontFamily: Fonts.display, fontSize: 28, color: Tinctures.argent, textAlign: 'center' },
  permissionBody: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: '#A0A3AA', textAlign: 'center', marginBottom: 8 },
  shade: { position: 'absolute', backgroundColor: 'rgba(18,19,22,0.55)' },
  frozen: { position: 'absolute' },
  corner: { position: 'absolute', borderColor: '#FFFFFF' },
  hint: { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: '#FFFFFF', fontFamily: Fonts.medium, fontSize: 14 },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  title: { color: '#FFFFFF', fontSize: 12, letterSpacing: 2 },
  round: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  shutterArea: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF' },
  sheet: { position: 'absolute', left: 12, right: 12, backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 14 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheetName: { fontFamily: Fonts.display, fontSize: 24, color: Tinctures.sable, letterSpacing: -0.4 },
  sheetBody: { fontFamily: Fonts.body, fontSize: 13, color: '#5F626A' },
  depthRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sheetButtons: { flexDirection: 'row', gap: 10 },
});
