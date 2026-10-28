import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { flagImages } from '@/data/generated/flags';
import type { FlagSource } from '@/data/types';
import { remoteFlagURL } from '@/services/remoteFlags';
import { usePalette } from '@/theme';

import { Icon } from './Icon';

/** Flags have many shapes; until one loads it's drawn at 3:2. */
const DEFAULT_ASPECT = 1.5;
const aspects = new Map<string, number>();

/** A flag fitted inside a width × height box, keeping its own proportions. */
export function FlagImage({ flag, width, height, cornerRadius = 4, style }: {
  flag: FlagSource;
  width: number;
  height: number;
  cornerRadius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const bundled = flag.asset ? flagImages[flag.asset] : undefined;
  const key = flag.asset ?? flag.commons ?? flag.wikidata ?? '';
  const [remote, setRemote] = useState<{ key: string; url: string | null } | null>(null);
  const [aspect, setAspect] = useState(aspects.get(key) ?? DEFAULT_ASPECT);

  useEffect(() => {
    if (bundled || !(flag.commons || flag.wikidata)) return;
    let cancelled = false;
    void remoteFlagURL(flag).then((url) => {
      if (!cancelled) setRemote({ key, url });
    });
    return () => {
      cancelled = true;
    };
  }, [bundled, flag, key]);

  const source = bundled ?? (remote?.key === key && remote.url ? { uri: remote.url } : null);
  const fitted = Math.min(width, height * aspect);
  const box = { width: fitted, height: fitted / aspect };

  return (
    <View style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}>
      {source ? (
        <Image
          source={source}
          style={[box, { borderRadius: cornerRadius, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.18)' }]}
          contentFit="fill"
          cachePolicy="disk"
          transition={100}
          accessibilityIgnoresInvertColors
          onLoad={(event) => {
            const ratio = event.source.width / event.source.height;
            if (Number.isFinite(ratio) && ratio > 0) {
              aspects.set(key, ratio);
              setAspect(ratio);
            }
          }}
        />
      ) : (
        <View style={[box, { borderRadius: cornerRadius, backgroundColor: palette.fill, alignItems: 'center', justifyContent: 'center' }]}>
          <Icon name="flag" size={Math.min(box.height * 0.5, 28)} color={palette.tertiaryText} />
        </View>
      )}
    </View>
  );
}
