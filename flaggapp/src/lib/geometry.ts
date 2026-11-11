import type { Pack, Region } from '@/data/regions';

/**
 * Map geometry for packs, drawn as SVG in a Web Mercator projection measured in degrees:
 * x is longitude, y grows southwards. Longitudes are shifted per polygon so packs that
 * cross the 180th meridian (Russia, Fiji, the Pacific) stay in one piece.
 */
const MAX_LATITUDE = 85;

export const projectY = (latitude: number) => {
  const phi = (Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude)) * Math.PI) / 180;
  return (-Math.log(Math.tan(Math.PI / 4 + phi / 2)) * 180) / Math.PI;
};

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProjectedRegion {
  region: Region;
  /** SVG path data for all polygons (even-odd fill makes holes). */
  path: string;
  /** Projected rings as flat [x, y, …]; each polygon's first ring is its outline. */
  polygons: number[][][];
  bounds: Rect | null;
  /** Marker point [x, y], if the region gets one. */
  marker: [number, number] | null;
  label: [number, number] | null;
}

export interface PackGeometry {
  regions: ProjectedRegion[];
  basemapPath: string;
  /** The pack's camera as a projected rectangle. */
  initial: Rect;
  /** Everything drawn, for limiting how far the map can be dragged. */
  bounds: Rect;
}

/** Shifts a longitude by whole turns to within 180° of a reference. */
const wrap = (longitude: number, reference: number) => longitude - 360 * Math.round((longitude - reference) / 360);

function meanLongitude(ring: number[]): number {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 2) sum += ring[i];
  return sum / Math.max(1, ring.length / 2);
}

function projectPolygon(polygon: number[][], centerLongitude: number): number[][] {
  const outline = polygon[0] ?? [];
  const shift = wrap(meanLongitude(outline), centerLongitude) - meanLongitude(outline);
  return polygon.map((ring) => {
    const projected = new Array<number>(ring.length);
    for (let i = 0; i < ring.length; i += 2) {
      projected[i] = ring[i] + shift;
      projected[i + 1] = projectY(ring[i + 1]);
    }
    return projected;
  });
}

function pathFor(polygons: number[][][]): string {
  let d = '';
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (let i = 0; i < ring.length; i += 2) d += `${i === 0 ? 'M' : 'L'}${ring[i].toFixed(3)} ${ring[i + 1].toFixed(3)}`;
      d += 'Z';
    }
  }
  return d;
}

function boundsOf(polygons: number[][][]): Rect | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const polygon of polygons) {
    const ring = polygon[0] ?? [];
    for (let i = 0; i < ring.length; i += 2) {
      minX = Math.min(minX, ring[i]); maxX = Math.max(maxX, ring[i]);
      minY = Math.min(minY, ring[i + 1]); maxY = Math.max(maxY, ring[i + 1]);
    }
  }
  return Number.isFinite(minX) ? { x: minX, y: minY, width: maxX - minX, height: maxY - minY } : null;
}

export function unionRects(rects: (Rect | null)[]): Rect | null {
  const valid = rects.filter((rect): rect is Rect => rect != null);
  if (valid.length === 0) return null;
  const minX = Math.min(...valid.map((r) => r.x));
  const minY = Math.min(...valid.map((r) => r.y));
  const maxX = Math.max(...valid.map((r) => r.x + r.width));
  const maxY = Math.max(...valid.map((r) => r.y + r.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function projectPack(pack: Pack, basemap: number[][][], markerRegion: (region: Region) => boolean): PackGeometry {
  const [centerLatitude, centerLongitude] = pack.camera.center;
  const [latitudeSpan, longitudeSpan] = pack.camera.span;
  const regions = pack.regions.map((region): ProjectedRegion => {
    const polygons = region.polygons.map((polygon) => projectPolygon(polygon, centerLongitude));
    const label = region.label ? ([wrap(region.label[1], centerLongitude), projectY(region.label[0])] as [number, number]) : null;
    return {
      region,
      path: pathFor(polygons),
      polygons,
      bounds: boundsOf(polygons),
      marker: markerRegion(region) ? label : null,
      label,
    };
  });
  const top = projectY(Math.min(MAX_LATITUDE, centerLatitude + latitudeSpan / 2));
  const bottom = projectY(Math.max(-MAX_LATITUDE, centerLatitude - latitudeSpan / 2));
  const initial = { x: wrap(centerLongitude, centerLongitude) - longitudeSpan / 2, y: top, width: longitudeSpan, height: bottom - top };
  // Only the land near the pack: the detailed basemap is the whole world, and drawing all of
  // it under a map of Andorra would be slow for no benefit.
  const margin = Math.max(initial.width, initial.height) * 1.5 + 4;
  const near = { x: initial.x - margin, y: initial.y - margin, width: initial.width + margin * 2, height: initial.height + margin * 2 };
  const basemapPolygons = basemap
    .map((polygon) => projectPolygon(polygon, centerLongitude))
    .filter((polygon) => {
      const b = boundsOf([polygon]);
      return b != null && b.x < near.x + near.width && b.x + b.width > near.x && b.y < near.y + near.height && b.y + b.height > near.y;
    });
  return {
    regions,
    basemapPath: pathFor(basemapPolygons),
    initial,
    bounds: unionRects([initial, ...regions.map((r) => r.bounds)]) ?? initial,
  };
}

/** Even-odd test against all rings of a polygon, so holes (enclaves) are excluded. */
function pointInPolygon(x: number, y: number, polygon: number[][]): boolean {
  let inside = false;
  for (const ring of polygon) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const xi = ring[i], yi = ring[i + 1], xj = ring[j], yj = ring[j + 1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/** Markers are only for places too small to tap: shown when the shape is under this many points across. */
export const MARKER_THRESHOLD = 10;

export function showsMarkerAt(projected: ProjectedRegion, scale: number): boolean {
  if (!projected.marker) return false;
  const b = projected.bounds;
  return !b || Math.max(b.width, b.height) * scale < MARKER_THRESHOLD;
}

/**
 * The region at a projected point. Visible markers (tiny places) win within `markerRadius`,
 * nearest first; otherwise the region whose shape contains the point.
 */
export function regionAt(geometry: PackGeometry, x: number, y: number, markerRadius: number, scale = Infinity): Region | null {
  let nearest: { region: Region; distance: number } | null = null;
  for (const projected of geometry.regions) {
    if (!projected.marker || !showsMarkerAt(projected, scale)) continue;
    const distance = Math.hypot(projected.marker[0] - x, projected.marker[1] - y);
    if (distance <= markerRadius && (!nearest || distance < nearest.distance)) nearest = { region: projected.region, distance };
  }
  if (nearest) return nearest.region;
  for (const projected of geometry.regions) {
    const b = projected.bounds;
    if (!b || x < b.x || x > b.x + b.width || y < b.y || y > b.y + b.height) continue;
    if (projected.polygons.some((polygon) => pointInPolygon(x, y, polygon))) return projected.region;
  }
  return null;
}

/** A rectangle framing a region, at least `minimumSize` degrees across. */
export function focusRect(projected: ProjectedRegion, minimumSize = 2): Rect | null {
  const b = projected.bounds;
  if (b) {
    const width = Math.max(b.width * 1.8, minimumSize);
    const height = Math.max(b.height * 1.8, minimumSize);
    return { x: b.x + b.width / 2 - width / 2, y: b.y + b.height / 2 - height / 2, width, height };
  }
  if (projected.label) {
    const size = 12;
    return { x: projected.label[0] - size / 2, y: projected.label[1] - size / 2, width: size, height: size };
  }
  return null;
}

/** A view: the top-left corner in projected units, and a scale in points per unit. */
export interface View {
  x: number;
  y: number;
  scale: number;
}

/** The view that fits a rectangle into a screen area, centred. */
export function fitView(rect: Rect, screenWidth: number, screenHeight: number): View {
  const scale = Math.min(screenWidth / Math.max(rect.width, 1e-6), screenHeight / Math.max(rect.height, 1e-6));
  return {
    x: rect.x + rect.width / 2 - screenWidth / scale / 2,
    y: rect.y + rect.height / 2 - screenHeight / scale / 2,
    scale,
  };
}

/** Zooms by `factor` about a screen point, then keeps some of the map on screen. */
export function zoomView(view: View, factor: number, focusX: number, focusY: number, limits: { min: number; max: number }): View {
  const scale = Math.max(limits.min, Math.min(limits.max, view.scale * factor));
  return {
    x: view.x + focusX / view.scale - focusX / scale,
    y: view.y + focusY / view.scale - focusY / scale,
    scale,
  };
}

/** Keeps the centre of the screen within the drawn area. */
export function clampView(view: View, bounds: Rect, screenWidth: number, screenHeight: number): View {
  const halfWidth = screenWidth / view.scale / 2;
  const halfHeight = screenHeight / view.scale / 2;
  const centerX = Math.max(bounds.x, Math.min(bounds.x + bounds.width, view.x + halfWidth));
  const centerY = Math.max(bounds.y, Math.min(bounds.y + bounds.height, view.y + halfHeight));
  return { ...view, x: centerX - halfWidth, y: centerY - halfHeight };
}
