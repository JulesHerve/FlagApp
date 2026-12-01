import { Platform } from 'react-native';
import { create } from 'zustand';

import { catalog, catalogEntries } from '@/data/catalog';
import type { CatalogEntry } from '@/data/types';
import { packNiches } from '@/lib/niches';
import { useAppStore } from '@/state/store';

import { isExpoGo } from './auth';
import { reportError } from './crashReports';
import { confirmAction } from './dialogs';
import { phoneApp } from '@/lib/platform';

/**
 * Three tiers by kind of flag: Free (countries, islands, micronations and pirate flags),
 * Uncommon (states, provinces, counties, cities and towns, and historical flags) and Niche
 * (peoples and disputed lands, organisations and militaries, signal flags and royal
 * standards, and everything in Uncommon too). Each paid tier is a one-off purchase. The
 * daily challenge and the flag of the day are free whatever their packs.
 *
 * Real purchases use StoreKit / Google Play through expo-iap, in an app built from Xcode (or
 * EAS). On the web there is no store, so a test store unlocks tiers for free, clearly
 * labelled, so the paywall can still be tried out.
 */
export type TierID = 'free' | 'uncommon' | 'niche';

export interface Tier {
  id: TierID;
  title: string;
  tagline: string;
  /** The kinds of flag (src/lib/niches.ts) whose packs this tier unlocks. */
  niches: string[];
  productID: string | null;
}

export const UNCOMMON_PRODUCT_ID = 'com.julesherve.flagapp.uncommon';
export const NICHE_PRODUCT_ID = 'com.julesherve.flagapp.niche';
/**
 * Niche for people who already own Uncommon, priced at the difference (5.99 − 2.99), so
 * nobody pays twice for Uncommon's packs. Only offered to Uncommon owners.
 */
export const NICHE_UPGRADE_PRODUCT_ID = 'com.julesherve.flagapp.niche.upgrade';

export const TIERS: Tier[] = [
  {
    id: 'free',
    title: 'Free',
    tagline: 'Every country, every island, micronations and pirate flags.',
    niches: ['countries', 'islands', 'micronations', 'pirates'],
    productID: null,
  },
  {
    id: 'uncommon',
    title: 'Uncommon',
    tagline: 'States and provinces, counties, cities and towns, and flags from history.',
    niches: ['states', 'counties', 'towns', 'lost'],
    productID: UNCOMMON_PRODUCT_ID,
  },
  {
    id: 'niche',
    title: 'Niche',
    tagline: 'Peoples and disputed lands, militaries and organisations, signal flags and royal standards. Includes Uncommon.',
    niches: ['peoples', 'organisations', 'signals', 'royals'],
    productID: NICHE_PRODUCT_ID,
  },
];

const TIER_ORDER: TierID[] = ['free', 'uncommon', 'niche'];

/**
 * The tier a pack belongs to: the cheapest tier of any of its kinds, so an island pack that's
 * also a list of municipalities is free.
 */
export function tierForNiches(niches: readonly string[]): Tier {
  const ids = niches.map((niche) => TIERS.find((tier) => tier.niches.includes(niche))?.id ?? 'niche');
  const best = TIER_ORDER.find((id) => ids.includes(id)) ?? 'niche';
  return TIERS.find((tier) => tier.id === best)!;
}

const packTiers = new Map<string, Tier>(
  catalog.sections.flatMap((section) =>
    section.packs.map((entry) => [entry.id, tierForNiches(packNiches(entry.id, entry.title, section.id))] as const),
  ),
);

/** The tier that unlocks a pack. Packs outside the catalog (the daily challenge) are free. */
export const tierForPack = (packID: string): Tier => packTiers.get(packID) ?? TIERS[0];

export const tierByID = (id: string | undefined | null): Tier | null => TIERS.find((tier) => tier.id === id) ?? null;

/** The available packs a tier unlocks (not counting Uncommon's inside Niche). */
export const tierEntries = (tier: Tier): CatalogEntry[] =>
  catalogEntries.filter((entry) => entry.available && tierForPack(entry.id).id === tier.id);

export const ALL_PRODUCT_IDS = [UNCOMMON_PRODUCT_ID, NICHE_PRODUCT_ID, NICHE_UPGRADE_PRODUCT_ID];

const ownsNiche = (owned: readonly string[]) =>
  owned.includes(NICHE_PRODUCT_ID) || (owned.includes(NICHE_UPGRADE_PRODUCT_ID) && owned.includes(UNCOMMON_PRODUCT_ID));

/** Whether `owned` product IDs unlock a tier. Niche includes everything in Uncommon. */
export function isTierUnlocked(tier: TierID, owned: readonly string[]): boolean {
  switch (tier) {
    case 'free':
      return true;
    case 'uncommon':
      return owned.includes(UNCOMMON_PRODUCT_ID) || ownsNiche(owned);
    case 'niche':
      return ownsNiche(owned);
  }
}

export const isPackUnlocked = (packID: string, owned: readonly string[]) => isTierUnlocked(tierForPack(packID).id, owned);

/** The product that unlocks a tier for this person: Niche is the cheaper upgrade for Uncommon owners. */
export function productForTier(tier: Tier, owned: readonly string[]): string | null {
  if (tier.id === 'niche' && owned.includes(UNCOMMON_PRODUCT_ID)) return NICHE_UPGRADE_PRODUCT_ID;
  return tier.productID;
}

export interface StoreProduct {
  id: string;
  title: string;
  displayPrice: string;
}

/** Shown by the test store; real prices come from App Store Connect. */
const TEST_PRODUCTS: StoreProduct[] = [
  { id: UNCOMMON_PRODUCT_ID, title: 'Uncommon', displayPrice: '$2.99' },
  { id: NICHE_PRODUCT_ID, title: 'Niche', displayPrice: '$5.99' },
  { id: NICHE_UPGRADE_PRODUCT_ID, title: 'Niche (upgrade from Uncommon)', displayPrice: '$2.99' },
];

interface PurchaseState {
  /** "store" uses the App Store / Google Play; "test" is the free stand-in for the web. */
  mode: 'store' | 'test';
  products: Record<string, StoreProduct>;
  purchasingID: string | null;
  errorMessage: string | null;
}

type IapModule = typeof import('expo-iap');

function iapModule(): IapModule | null {
  if (isExpoGo || Platform.OS === 'web') return null;
  try {
    // Loaded lazily: the native module only exists in development and store builds.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-iap');
  } catch {
    return null;
  }
}

const iap = iapModule();

export const usePurchases = create<PurchaseState>(() => ({
  mode: iap ? 'store' : 'test',
  products: iap ? {} : Object.fromEntries(TEST_PRODUCTS.map((product) => [product.id, product])),
  purchasingID: null,
  errorMessage: null,
}));

const addOwned = (id: string) => {
  const { ownedProducts, setOwnedProducts } = useAppStore.getState();
  if (!ownedProducts.includes(id)) setOwnedProducts([...ownedProducts, id]);
};

let started = false;

/** Connects to the store, loads prices and current purchases. Call once at launch. */
export async function startPurchases(): Promise<void> {
  if (!iap || started) return;
  started = true;
  try {
    await iap.initConnection();
    iap.purchaseUpdatedListener(async (purchase) => {
      try {
        await iap.finishTransaction({ purchase, isConsumable: false });
      } finally {
        addOwned(purchase.productId);
        usePurchases.setState({ purchasingID: null });
      }
    });
    iap.purchaseErrorListener((error) => {
      usePurchases.setState({
        purchasingID: null,
        errorMessage: iap.isUserCancelledError(error) ? null : error.message,
      });
    });
    const products = await iap.fetchProducts({ skus: ALL_PRODUCT_IDS, type: 'in-app' });
    usePurchases.setState({
      products: Object.fromEntries((products ?? []).map((product) => [product.id,
        { id: product.id, title: product.displayName ?? product.title, displayPrice: product.displayPrice }])),
    });
    await refreshEntitlements();
  } catch (error) {
    reportError(error, 'store connection');
    usePurchases.setState({ errorMessage: error instanceof Error ? error.message : String(error) });
  }
}

/** Replaces the cached purchases with what the store reports (drops refunded ones). */
async function refreshEntitlements(): Promise<void> {
  if (!iap) return;
  const purchases = await iap.getAvailablePurchases();
  useAppStore.getState().setOwnedProducts([...new Set(purchases.map((purchase) => purchase.productId))]);
}

export async function purchase(productID: string): Promise<void> {
  if (usePurchases.getState().purchasingID) return;
  if (!iap) {
    const product = usePurchases.getState().products[productID];
    const confirmed = await confirmAction(
      'Test purchase',
      `Purchases need ${phoneApp}. Here, "${product?.title ?? productID}" unlocks for free so you can try it out.`,
      'Unlock',
      false,
    );
    if (confirmed) addOwned(productID);
    return;
  }
  usePurchases.setState({ purchasingID: productID, errorMessage: null });
  try {
    await iap.requestPurchase({ request: { apple: { sku: productID }, google: { skus: [productID] } }, type: 'in-app' });
  } catch (error) {
    usePurchases.setState({
      purchasingID: null,
      errorMessage: iap.isUserCancelledError(error) ? null : error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Restores purchases made with the same Apple Account. Purchases also come back on their own
 * at every launch (refreshEntitlements); App Review still expects a way to ask for it, so
 * Account & settings keeps a small "Restore purchases" row.
 */
export async function restorePurchases(): Promise<void> {
  if (!iap) return;
  try {
    await iap.restorePurchases();
    await refreshEntitlements();
  } catch (error) {
    usePurchases.setState({ errorMessage: error instanceof Error ? error.message : String(error) });
  }
}

/** Test store only: locks everything again. */
export function resetTestPurchases(): void {
  if (!iap) useAppStore.getState().setOwnedProducts([]);
}

export const clearPurchaseError = () => usePurchases.setState({ errorMessage: null });
