import { basemap, loadPack } from '@/data/catalog';

import { fitView, projectPack, regionAt } from '../geometry';

describe('map geometry', () => {
  test('tapping inside a country finds it; tiny places are found by their marker', () => {
    const world = loadPack('world-countries')!;
    const geometry = projectPack(world, basemap.polygons, (r) => Boolean(r.marker) || r.polygons.length === 0);
    const at = (lat: number, lon: number, scale = 2) => {
      const y = -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180 / Math.PI;
      return regionAt(geometry, lon, y, 8 / scale, scale)?.id;
    };
    expect(at(-10, -55)).toBe('BR');
    expect(at(60, 100)).toBe('RU');
    expect(at(-29.6, 28.2)).toBe('LS'); // Lesotho, an enclave inside South Africa
    expect(at(-30, 24)).toBe('ZA');
    expect(at(30, -40)).toBeUndefined(); // the Atlantic
    const vatican = world.regions.find((r) => r.id === 'VA')!;
    expect(at(vatican.label![0], vatican.label![1])).toBe('VA');
    const view = fitView(geometry.initial, 390, 320);
    expect(view.scale).toBeGreaterThan(0);
  });

  test('Russia stays in one piece across the 180th meridian', () => {
    const russia = loadPack('ru-federal-subjects')!;
    const geometry = projectPack(russia, basemap.polygons, () => false);
    const chukotka = geometry.regions.find((r) => r.region.id === 'RU-CHU')!;
    expect(chukotka.bounds!.x).toBeGreaterThan(150);
    expect(chukotka.bounds!.x + chukotka.bounds!.width).toBeLessThan(200);
  });
});
