import { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  GestureDetector, useExclusiveGestures, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture,
} from 'react-native-gesture-handler';
import Svg, { Circle, Path } from 'react-native-svg';

import { basemap } from '@/data/catalog';
import { showsMarker, type Pack, type Region } from '@/data/regions';
import {
  clampView, fitView, focusRect, projectPack, regionAt, showsMarkerAt, zoomView, type PackGeometry, type View as MapView,
} from '@/lib/geometry';
import { DarkMapPalette, MapPalette, usePalette } from '@/theme';

import { Icon } from './Icon';
import { GlassSurface, liquidGlass } from './Glass';

const geometries = new Map<string, PackGeometry>();

/** Projected shapes for a pack, built once and cached. */
export function geometryFor(pack: Pack): PackGeometry {
  let geometry = geometries.get(pack.id);
  if (!geometry) {
    geometry = projectPack(pack, basemap.polygons, showsMarker);
    geometries.set(pack.id, geometry);
  }
  return geometry;
}

const MARKER_RADIUS = 5;
const TAP_RADIUS = 16;

interface Props {
  pack: Pack;
  /** Fill colour for each region. */
  fill: (region: Region) => string;
  /** Tapping the map; null when the tap hits no region. */
  onTapRegion?: (region: Region | null) => void;
  /** Zooms to this region whenever it changes. */
  focus?: Region | null;
  /** False for a still picture (e.g. the share card): no gestures or buttons. */
  interactive?: boolean;
  /** Draw on Sable, for the Atlas's dark map card. */
  dark?: boolean;
  /**
   * Called with true while a finger is on the map and false when it lifts, so a scrolling
   * page around it can stop scrolling and leave the drag to the map.
   */
  onTouchingChange?: (touching: boolean) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * A pack's regions drawn as an "atlas" map: no base-map labels to give answers away, and a
 * coarse land layer underneath for context. Pinch to zoom, drag to pan, tap a region.
 */
export function PackMap({ pack, fill, onTapRegion, focus, interactive = true, dark = false, onTouchingChange, style }: Props) {
  const palette = usePalette();
  const colours = dark ? { ...MapPalette, ...DarkMapPalette } : MapPalette;
  const geometry = geometryFor(pack);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [view, setView] = useState<MapView | null>(null);
  const [appliedFocus, setAppliedFocus] = useState<string | null>(null);

  const initial = size ? fitView(geometry.initial, size.width, size.height) : null;
  const limits = initial ? { min: initial.scale * 0.6, max: initial.scale * 80 } : { min: 0, max: Infinity };
  const current = view ?? initial;

  // Zoom to the focus region when it changes (adjusting state while rendering, as React
  // recommends for state derived from props).
  if (size && focus && focus.id !== appliedFocus) {
    const projected = geometry.regions.find((r) => r.region.id === focus.id);
    const rect = projected ? focusRect(projected) : null;
    setAppliedFocus(focus.id);
    if (rect) setView(fitView(rect, size.width, size.height));
  } else if (!focus && appliedFocus) {
    setAppliedFocus(null);
  }

  // The live transform while a gesture is in progress; committed to `view` when it ends,
  // so the SVG is redrawn sharply at the new zoom.
  const [translateX] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(1));
  const gesture = useRef({ scale: 1, scaleBase: 1, focalX: 0, focalY: 0, panX: 0, panY: 0, panBaseX: 0, panBaseY: 0 });

  const applyTransform = () => {
    if (!size || !current) return;
    const g = gesture.current;
    const s = Math.max(limits.min / current.scale, Math.min(limits.max / current.scale, g.scale));
    translateX.setValue((1 - s) * (g.focalX - size.width / 2) + g.panX);
    translateY.setValue((1 - s) * (g.focalY - size.height / 2) + g.panY);
    scale.setValue(s);
  };

  const commit = () => {
    if (!size || !current) return;
    const g = gesture.current;
    const s = Math.max(limits.min / current.scale, Math.min(limits.max / current.scale, g.scale));
    const next = {
      x: current.x - ((1 - s) * g.focalX + g.panX) / (current.scale * s),
      y: current.y - ((1 - s) * g.focalY + g.panY) / (current.scale * s),
      scale: current.scale * s,
    };
    setView(clampView(next, geometry.bounds, size.width, size.height));
    g.panBaseX += g.panX;
    g.panBaseY += g.panY;
    g.panX = 0;
    g.panY = 0;
    g.scaleBase *= g.scale;
    g.scale = 1;
    translateX.setValue(0);
    translateY.setValue(0);
    scale.setValue(1);
  };

  const pinch = usePinchGesture({
    runOnJS: true,
    enabled: interactive,
    onActivate: (event) => {
      gesture.current.focalX = event.focalX;
      gesture.current.focalY = event.focalY;
      gesture.current.scaleBase = 1;
    },
    onUpdate: (event) => {
      gesture.current.scale = event.scale / gesture.current.scaleBase;
      applyTransform();
    },
    onDeactivate: commit,
  });

  const pan = usePanGesture({
    runOnJS: true,
    enabled: interactive,
    minDistance: 4,
    onActivate: () => {
      gesture.current.panBaseX = 0;
      gesture.current.panBaseY = 0;
    },
    onUpdate: (event) => {
      gesture.current.panX = event.translationX - gesture.current.panBaseX;
      gesture.current.panY = event.translationY - gesture.current.panBaseY;
      applyTransform();
    },
    onDeactivate: commit,
  });

  const tap = useTapGesture({
    runOnJS: true,
    enabled: interactive && onTapRegion != null,
    // A tap is a tap: a finger that moves is panning, and never opens a region.
    maxDistance: 8,
    onActivate: (event) => {
      if (!current || !onTapRegion) return;
      const x = current.x + event.x / current.scale;
      const y = current.y + event.y / current.scale;
      onTapRegion(regionAt(geometry, x, y, TAP_RADIUS / current.scale, current.scale));
    },
  });

  // Pinch and pan together; a tap only counts once both have failed (the finger didn't move).
  const gestures = useExclusiveGestures(useSimultaneousGestures(pinch, pan), tap);

  const zoomBy = (factor: number) => {
    if (!size || !current) return;
    setView(clampView(zoomView(current, factor, size.width / 2, size.height / 2, limits), geometry.bounds, size.width, size.height));
  };

  const map = size && current && (
    <Svg
      width={size.width}
      height={size.height}
      viewBox={`${current.x} ${current.y} ${size.width / current.scale} ${size.height / current.scale}`}>
      <Path d={geometry.basemapPath} fill={colours.context} fillRule="evenodd" />
      {geometry.regions.map((projected) =>
        projected.path ? (
          <Path
            key={projected.region.id}
            d={projected.path}
            fill={fill(projected.region)}
            fillRule="evenodd"
            stroke={colours.border}
            strokeWidth={0.6 / current.scale}
            strokeLinejoin="round"
          />
        ) : null,
      )}
      {geometry.regions.map((projected) =>
        projected.marker && showsMarkerAt(projected, current.scale) ? (
          <Circle
            key={`marker-${projected.region.id}`}
            cx={projected.marker[0]}
            cy={projected.marker[1]}
            r={MARKER_RADIUS / current.scale}
            fill={fill(projected.region)}
            stroke={colours.border}
            strokeWidth={1 / current.scale}
          />
        ) : null,
      )}
    </Svg>
  );

  return (
    <View
      style={[styles.container, { backgroundColor: colours.ocean }, style]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0 && (width !== size?.width || height !== size?.height)) {
          setSize({ width, height });
          setView(null);
          setAppliedFocus(null);
        }
      }}
      onTouchStart={interactive && onTouchingChange ? () => onTouchingChange(true) : undefined}
      onTouchEnd={interactive && onTouchingChange ? () => onTouchingChange(false) : undefined}
      onTouchCancel={interactive && onTouchingChange ? () => onTouchingChange(false) : undefined}
      accessibilityLabel={`Map of ${pack.title}`}>
      {map && (interactive ? (
        <GestureDetector gesture={gestures}>
          <Animated.View style={{ flex: 1, transform: [{ translateX }, { translateY }, { scale }] }}>{map}</Animated.View>
        </GestureDetector>
      ) : map)}
      {interactive && size && (liquidGlass ? (
        // Liquid Glass, as in Apple Maps: zoom in and out share one capsule, reset has its own.
        <View style={styles.controls}>
          <GlassSurface interactive style={styles.glassZoom}>
            <Pressable onPress={() => zoomBy(1.8)} accessibilityRole="button" accessibilityLabel="Zoom in" style={styles.glassButton}>
              <Icon name="plus" size={16} color={palette.text} />
            </Pressable>
            <View style={[styles.glassDivider, { backgroundColor: palette.separator }]} />
            <Pressable onPress={() => zoomBy(1 / 1.8)} accessibilityRole="button" accessibilityLabel="Zoom out" style={styles.glassButton}>
              <Icon name="minus" size={16} color={palette.text} />
            </Pressable>
          </GlassSurface>
          <GlassSurface interactive style={styles.glassReset}>
            <Pressable onPress={() => setView(null)} accessibilityRole="button" accessibilityLabel="Reset map" style={styles.glassButton}>
              <Icon name="reset" size={16} color={palette.text} />
            </Pressable>
          </GlassSurface>
        </View>
      ) : (
        <View style={styles.controls}>
          {[
            { icon: 'plus', label: 'Zoom in', action: () => zoomBy(1.8) },
            { icon: 'minus', label: 'Zoom out', action: () => zoomBy(1 / 1.8) },
            { icon: 'reset', label: 'Reset map', action: () => setView(null) },
          ].map((control) => (
            <Pressable
              key={control.icon}
              onPress={control.action}
              accessibilityRole="button"
              accessibilityLabel={control.label}
              style={({ pressed }) => [styles.control, { backgroundColor: palette.card, opacity: pressed ? 0.7 : 0.92 }]}>
              <Icon name={control.icon} size={16} color={palette.text} />
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: MapPalette.ocean, overflow: 'hidden' },
  controls: { position: 'absolute', right: 8, bottom: 8, gap: 8, alignItems: 'center' },
  glassZoom: { width: 40, borderRadius: 20, overflow: 'hidden' },
  glassReset: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden' },
  glassButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  glassDivider: { height: StyleSheet.hairlineWidth, marginHorizontal: 9 },
  control: {
    width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2,
  },
});
