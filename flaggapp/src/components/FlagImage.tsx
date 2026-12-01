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

/** Flags that aren't plain rectangles (swallowtails, pennants…), from tools/flag_cutouts.py. */
const cutouts = new Set<string>(require('../../assets/packs/flag-cutouts.json') as string[]);
export const isShapedFlag = (asset: string | undefined) => asset != null && cutouts.has(asset);

/** Directions for drawing a shaped flag's white border: copies of its silhouette around it. */
const RING = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2), Math.sin((i / 16) * Math.PI * 2)] as const);

/**
 * A flag fitted inside a width × height box, keeping its own proportions. With `mat`, it sits
 * in a white border that many pixels wide, with a shadow under it so even a white flag stands
 * out. A flag that isn't a rectangle gets a border in its own shape, not a white box.
 */
export function FlagImage({ flag, width, height, cornerRadius = 4, mat = 0, shadow = 'soft', style }: {
  flag: FlagSource;
  width: number;
  height: number;
  cornerRadius?: number;
  /** Width of a white border around the flag (0 for none). */
  mat?: number;
  /** The border's shadow: soft on cards, lifted on a colour field. */
  shadow?: 'soft' | 'lifted' | 'none';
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
  const fitted = Math.min(width - mat * 2, (height - mat * 2) * aspect);
  const box = { width: fitted, height: fitted / aspect };
  const shaped = mat > 0 && source != null && isShapedFlag(flag.asset);
  const lift = shadow === 'none' ? null : shadowFor(shadow, box.height);
  const onLoad = (event: { source: { width: number; height: number } }) => {
    const ratio = event.source.width / event.source.height;
    if (Number.isFinite(ratio) && ratio > 0) {
      aspects.set(key, ratio);
      setAspect(ratio);
    }
  };

  if (mat > 0 && source) {
    return (
      <View style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}>
        {shaped ? (
          // The border follows the flag's outline: white copies of its silhouette, nudged
          // outwards all round. iOS draws the shadow from the drawn shape, not a box.
          <View style={[{ width: box.width + mat * 2, height: box.height + mat * 2 }, lift]}>
            {RING.map(([dx, dy], i) => (
              <Image
                key={i}
                source={source}
                tintColor="#FFFFFF"
                contentFit="fill"
                style={{ position: 'absolute', left: mat + dx * mat, top: mat + dy * mat, width: box.width, height: box.height }}
              />
            ))}
            <Image
              source={source}
              contentFit="fill"
              cachePolicy="disk"
              accessibilityIgnoresInvertColors
              onLoad={onLoad}
              style={{ position: 'absolute', left: mat, top: mat, width: box.width, height: box.height }}
            />
          </View>
        ) : (
          <View style={[{ padding: mat, backgroundColor: '#FFFFFF', borderRadius: Math.min(cornerRadius, 2) + mat / 2 }, lift]}>
            <Image
              source={source}
              style={[box, { borderRadius: Math.min(cornerRadius, 2) }]}
              contentFit="fill"
              cachePolicy="disk"
              transition={100}
              accessibilityIgnoresInvertColors
              onLoad={onLoad}
            />
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}>
      {source ? (
        <Image
          source={source}
          style={[box, isShapedFlag(flag.asset)
            ? null
            : { borderRadius: cornerRadius, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.18)' }]}
          contentFit="fill"
          cachePolicy="disk"
          transition={100}
          accessibilityIgnoresInvertColors
          onLoad={onLoad}
        />
      ) : (
        <View style={[box, { borderRadius: cornerRadius, backgroundColor: palette.fill, alignItems: 'center', justifyContent: 'center' }]}>
          <Icon name="flag" size={Math.min(box.height * 0.5, 28)} color={palette.tertiaryText} />
        </View>
      )}
    </View>
  );
}

/** A shadow under a flag's white border, scaled to the flag. */
function shadowFor(kind: 'soft' | 'lifted', height: number): ViewStyle {
  const radius = kind === 'lifted' ? Math.max(4, Math.min(10, height * 0.08)) : Math.max(2, Math.min(5, height * 0.05));
  return {
    shadowColor: '#000000',
    shadowOpacity: kind === 'lifted' ? 0.28 : 0.2,
    shadowRadius: radius,
    shadowOffset: { width: 0, height: radius / 2 },
    elevation: kind === 'lifted' ? 6 : 2,
  };
}
