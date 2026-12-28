import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  GestureDetector, GestureHandlerRootView, useExclusiveGestures, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture,
} from 'react-native-gesture-handler';
import Svg, { Circle, Path } from 'react-native-svg';

import { basemap } from '@/data/catalog';
import { showsMarker, type Pack, type Region } from '@/data/regions';
import { t } from '@/i18n';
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
/** How much of the screen is drawn beyond each edge of an interactive map. */
const OVERSCAN = 0.5;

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
   * page around it can hold still and leave dragging and pinching to the map.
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

  // The map is drawn bigger than the screen (OVERSCAN of a screen on every side), so a drag
  // moves an already-drawn picture: nothing is redrawn while a finger moves. When a drag
  // nears the edge of what's drawn, or a gesture ends, the picture is redrawn around the new
  // view and the transform reset in the same frame, so it doesn't jump.
  const [translateX] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(1));
  const gesture = useRef({ scale: 1, focalX: 0, focalY: 0, panX: 0, panY: 0, panBaseX: 0, panBaseY: 0, pinching: false });
  // Latest values for the gesture callbacks, which may outlive a render.
  const latest = useRef({ size, current, limits });
  useLayoutEffect(() => {
    latest.current = { size, current, limits };
  });
  const pendingReset = useRef(false);

  const clampScale = (s: number) => {
    const { current: view, limits: l } = latest.current;
    return view ? Math.max(l.min / view.scale, Math.min(l.max / view.scale, s)) : s;
  };

  const applyTransform = () => {
    const { size: box } = latest.current;
    if (!box) return;
    const g = gesture.current;
    const s = clampScale(g.scale);
    translateX.setValue((1 - s) * (g.focalX - box.width / 2) + g.panX);
    translateY.setValue((1 - s) * (g.focalY - box.height / 2) + g.panY);
    scale.setValue(s);
  };

  /** Folds the live transform into `view`; the transform is reset once the new view is drawn. */
  const commit = () => {
    const { size: box, current: view } = latest.current;
    if (!box || !view) return;
    const g = gesture.current;
    const s = clampScale(g.scale);
    if (s === 1 && g.panX === 0 && g.panY === 0) return;
    const next = {
      x: view.x - ((1 - s) * g.focalX + g.panX) / (view.scale * s),
      y: view.y - ((1 - s) * g.focalY + g.panY) / (view.scale * s),
      scale: view.scale * s,
    };
    const clamped = clampView(next, geometry.bounds, box.width, box.height);
    latest.current = { ...latest.current, current: clamped };
    g.panBaseX += g.panX;
    g.panBaseY += g.panY;
    g.panX = 0;
    g.panY = 0;
    g.scale = 1;
    pendingReset.current = true;
    setView(clamped);
  };

  // Runs after the redrawn map is on screen: only now drop the old transform.
  useLayoutEffect(() => {
    if (!pendingReset.current) return;
    pendingReset.current = false;
    const g = gesture.current;
    if (g.panX === 0 && g.panY === 0 && g.scale === 1) {
      translateX.setValue(0);
      translateY.setValue(0);
      scale.setValue(1);
    } else {
      applyTransform();
    }
  });

  const pinch = usePinchGesture({
    runOnJS: true,
    enabled: interactive,
    onActivate: (event) => {
      gesture.current.pinching = true;
      gesture.current.focalX = event.focalX;
      gesture.current.focalY = event.focalY;
    },
    onUpdate: (event) => {
      gesture.current.scale = event.scale;
      applyTransform();
    },
    onDeactivate: () => {
      gesture.current.pinching = false;
      commit();
    },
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
      const g = gesture.current;
      g.panX = event.translationX - g.panBaseX;
      g.panY = event.translationY - g.panBaseY;
      applyTransform();
      // Nearly at the edge of what's drawn: redraw around here, mid-drag.
      const box = latest.current.size;
      if (box && !g.pinching && (Math.abs(g.panX) > box.width * OVERSCAN * 0.7 || Math.abs(g.panY) > box.height * OVERSCAN * 0.7)) commit();
    },
    onDeactivate: commit,
  });

  const tap = useTapGesture({
    runOnJS: true,
    enabled: interactive && onTapRegion != null,
    // A tap is a tap: a finger that moves is panning, and never opens a region.
    maxDistance: 8,
    onActivate: (event) => {
      const view = latest.current.current;
      if (!view || !onTapRegion) return;
      const x = view.x + event.x / view.scale;
      const y = view.y + event.y / view.scale;
      onTapRegion(regionAt(geometry, x, y, TAP_RADIUS / view.scale, view.scale));
    },
  });

  // Pinch and pan together; a tap only counts once both have failed (the finger didn't move).
  const gestures = useExclusiveGestures(useSimultaneousGestures(pinch, pan), tap);

  const zoomBy = (factor: number) => {
    if (!size || !current) return;
    setView(clampView(zoomView(current, factor, size.width / 2, size.height / 2, limits), geometry.bounds, size.width, size.height));
  };

  // The drawn area: the screen plus OVERSCAN of it on every side (none for a still map).
  const margin = interactive ? OVERSCAN : 0;
  const map = size && current && (() => {
    const ox = size.width * margin;
    const oy = size.height * margin;
    const width = size.width + 2 * ox;
    const height = size.height + 2 * oy;
    return (
      <Svg
        width={width}
        height={height}
        style={{ position: 'absolute', left: -ox, top: -oy }}
        pointerEvents="none"
        viewBox={`${current.x - ox / current.scale} ${current.y - oy / current.scale} ${width / current.scale} ${height / current.scale}`}>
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
  })();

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
      // Capture phase: the page stops scrolling as soon as a finger lands, before it can scroll.
      onTouchStartCapture={interactive && onTouchingChange ? () => onTouchingChange(true) : undefined}
      onTouchEndCapture={interactive && onTouchingChange
        // Only once the last finger lifts: one finger up mid-pinch keeps the page still.
        ? (event) => { if (event.nativeEvent.touches.length === 0) onTouchingChange(false); }
        : undefined}
      onTouchCancel={interactive && onTouchingChange ? () => onTouchingChange(false) : undefined}
      accessibilityLabel={t('Map of {title}', { title: pack.title })}>
      {map && (interactive ? (
        // Its own gesture root (the map is often in a native modal, outside the app's root view),
        // and gestures on a still view, so touch positions don't move with the map.
        <GestureHandlerRootView style={StyleSheet.absoluteFill}>
          <GestureDetector gesture={gestures}>
            <View style={StyleSheet.absoluteFill} collapsable={false}>
              <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }, { translateY }, { scale }] }]}>{map}</Animated.View>
            </View>
          </GestureDetector>
        </GestureHandlerRootView>
      ) : map)}
      {interactive && size && (liquidGlass ? (
        // Liquid Glass, as in Apple Maps: zoom in and out share one capsule, reset has its own.
        <View style={styles.controls}>
          <GlassSurface interactive style={styles.glassZoom}>
            <Pressable onPress={() => zoomBy(1.8)} accessibilityRole="button" accessibilityLabel={t('Zoom in')} style={styles.glassButton}>
              <Icon name="plus" size={16} color={palette.text} />
            </Pressable>
            <View style={[styles.glassDivider, { backgroundColor: palette.separator }]} />
            <Pressable onPress={() => zoomBy(1 / 1.8)} accessibilityRole="button" accessibilityLabel={t('Zoom out')} style={styles.glassButton}>
              <Icon name="minus" size={16} color={palette.text} />
            </Pressable>
          </GlassSurface>
          <GlassSurface interactive style={styles.glassReset}>
            <Pressable onPress={() => setView(null)} accessibilityRole="button" accessibilityLabel={t('Reset map')} style={styles.glassButton}>
              <Icon name="reset" size={16} color={palette.text} />
            </Pressable>
          </GlassSurface>
        </View>
      ) : (
        <View style={styles.controls}>
          {[
            { icon: 'plus', label: t('Zoom in'), action: () => zoomBy(1.8) },
            { icon: 'minus', label: t('Zoom out'), action: () => zoomBy(1 / 1.8) },
            { icon: 'reset', label: t('Reset map'), action: () => setView(null) },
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
