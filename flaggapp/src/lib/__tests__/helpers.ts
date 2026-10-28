import type { Pack, Region } from '@/data/regions';

export function makeRegion(id: string, options: Partial<Region> = {}): Region {
  return { id, name: id, difficulty: 2, flag: { asset: `Test/${id}` }, label: [0, 0], polygons: [], ...options };
}

export function makePack(regions: Region[], ignoredWords: string[] = []): Pack {
  return {
    id: 'test',
    version: 1,
    title: 'Test',
    category: 'national',
    level: 1,
    camera: { center: [0, 0], span: [10, 10] },
    ignoredWords,
    attribution: [],
    regions,
  };
}
