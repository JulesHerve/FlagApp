import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import {
  isPackUnlocked, isTierUnlocked, NICHE_PRODUCT_ID, NICHE_UPGRADE_PRODUCT_ID, productForTier, tierEntries, tierForNiches, tierForPack, TIERS, UNCOMMON_PRODUCT_ID,
} from '@/services/purchases';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);
jest.mock('@sentry/react-native', () => ({ init: jest.fn(), wrap: (c: unknown) => c, captureException: jest.fn() }));

test('three tiers by kind of flag', () => {
  expect(tierForPack('world-countries').id).toBe('free');
  expect(tierForPack('territories').id).toBe('free');
  expect(tierForPack('micronations').id).toBe('free');
  expect(tierForPack('pirate-flags').id).toBe('free');
  expect(tierForPack('us-states').id).toBe('uncommon');
  expect(tierForPack('extinct-states').id).toBe('uncommon');
  expect(tierForPack('si-municipalities').id).toBe('uncommon');
  expect(tierForPack('peoples').id).toBe('niche');
  expect(tierForPack('royal-standards').id).toBe('niche');
  expect(tierForPack('maritime').id).toBe('niche');
  // An island pack that's also municipalities is free: the cheapest of its kinds.
  expect(tierForNiches(['islands', 'towns']).id).toBe('free');
  // The daily challenge isn't a catalog pack, and is free.
  expect(tierForPack('daily').id).toBe('free');
});

test('every available pack has a tier, and every tier has packs', () => {
  for (const tier of TIERS) expect(tierEntries(tier).length).toBeGreaterThan(0);
});

test('Uncommon unlocks its packs; Niche unlocks everything', () => {
  expect(isTierUnlocked('free', [])).toBe(true);
  expect(isTierUnlocked('uncommon', [])).toBe(false);
  expect(isTierUnlocked('uncommon', [UNCOMMON_PRODUCT_ID])).toBe(true);
  expect(isTierUnlocked('niche', [UNCOMMON_PRODUCT_ID])).toBe(false);
  expect(isTierUnlocked('uncommon', [NICHE_PRODUCT_ID])).toBe(true);
  expect(isTierUnlocked('niche', [NICHE_PRODUCT_ID])).toBe(true);
  expect(isPackUnlocked('us-states', [])).toBe(false);
  expect(isPackUnlocked('world-countries', [])).toBe(true);
});

test('Uncommon owners upgrade to Niche for the difference', () => {
  const niche = TIERS.find((tier) => tier.id === 'niche')!;
  expect(productForTier(niche, [])).toBe(NICHE_PRODUCT_ID);
  expect(productForTier(niche, [UNCOMMON_PRODUCT_ID])).toBe(NICHE_UPGRADE_PRODUCT_ID);
  expect(isTierUnlocked('niche', [UNCOMMON_PRODUCT_ID, NICHE_UPGRADE_PRODUCT_ID])).toBe(true);
  // The upgrade alone (say, if Uncommon was refunded) unlocks nothing.
  expect(isTierUnlocked('niche', [NICHE_UPGRADE_PRODUCT_ID])).toBe(false);
});
