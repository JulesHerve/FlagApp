import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import { NicheLevel } from '../niche';
import { isLevelUnlocked, NICHE_PRODUCT_ID, productIDForLevel, tierForLevel, UNCOMMON_PRODUCT_ID } from '@/services/purchases';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

test('three tiers: free, uncommon and niche', () => {
  expect(tierForLevel(NicheLevel.Mainstream).id).toBe('free');
  expect(tierForLevel(NicheLevel.OffTheBeatenTrack).id).toBe('uncommon');
  expect(tierForLevel(NicheLevel.Niche).id).toBe('uncommon');
  expect(tierForLevel(NicheLevel.VeryNiche).id).toBe('niche');
  expect(tierForLevel(NicheLevel.UltraNiche).id).toBe('niche');
  expect(productIDForLevel(NicheLevel.Mainstream)).toBeNull();
});

test('Uncommon unlocks its levels; Niche unlocks everything', () => {
  expect(isLevelUnlocked(NicheLevel.Mainstream, [])).toBe(true);
  expect(isLevelUnlocked(NicheLevel.Niche, [])).toBe(false);
  expect(isLevelUnlocked(NicheLevel.Niche, [UNCOMMON_PRODUCT_ID])).toBe(true);
  expect(isLevelUnlocked(NicheLevel.UltraNiche, [UNCOMMON_PRODUCT_ID])).toBe(false);
  for (const level of [NicheLevel.OffTheBeatenTrack, NicheLevel.Niche, NicheLevel.VeryNiche, NicheLevel.UltraNiche]) {
    expect(isLevelUnlocked(level, [NICHE_PRODUCT_ID])).toBe(true);
  }
});
