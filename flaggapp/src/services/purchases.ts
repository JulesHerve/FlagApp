import { Platform } from 'react-native';
import { create } from 'zustand';

import { NicheLevel } from '@/lib/niche';
import { useAppStore } from '@/state/store';

import { isExpoGo } from './auth';
import { confirmAction } from './dialogs';

/**
 * One-off purchases, one per nicheness level: the deeper the level, the more niche its packs
 * (and the higher its price). Mainstream packs and the daily challenge are free;
 * "Everything" unlocks every level, including packs added later.
 *
 * Real purchases use StoreKit / Google Play through expo-iap, which needs a development or
 * store build. In Expo Go and on the web there is no store, so a test store unlocks levels
 * for free, clearly labelled, so the paywall can still be tried out.
 */
export const EVERYTHING_PRODUCT_ID = 'com.julesherve.flagapp.allpacks';

export function productIDForLevel(level: NicheLevel): string | null {
  return level === NicheLevel.Mainstream ? null : `com.julesherve.flagapp.level${level}`;
}

export const ALL_PRODUCT_IDS = [NicheLevel.OffTheBeatenTrack, NicheLevel.Niche, NicheLevel.VeryNiche, NicheLevel.UltraNiche]
  .map((level) => productIDForLevel(level)!)
  .concat(EVERYTHING_PRODUCT_ID);

/** Whether `owned` product IDs unlock a level. */
export function isLevelUnlocked(level: NicheLevel, owned: readonly string[]): boolean {
  const id = productIDForLevel(level);
  return id == null || owned.includes(id) || owned.includes(EVERYTHING_PRODUCT_ID);
}

export interface StoreProduct {
  id: string;
  title: string;
  displayPrice: string;
}

/** Shown by the test store; real prices come from App Store Connect. */
const TEST_PRODUCTS: StoreProduct[] = [
  { id: 'com.julesherve.flagapp.level2', title: 'Off the Beaten Track', displayPrice: '$1.99' },
  { id: 'com.julesherve.flagapp.level3', title: 'Niche', displayPrice: '$2.99' },
  { id: 'com.julesherve.flagapp.level4', title: 'Very Niche', displayPrice: '$3.99' },
  { id: 'com.julesherve.flagapp.level5', title: 'Ultra Niche', displayPrice: '$4.99' },
  { id: EVERYTHING_PRODUCT_ID, title: 'Everything', displayPrice: '$9.99' },
];

interface PurchaseState {
  /** "store" uses the App Store / Google Play; "test" is the free stand-in for Expo Go and web. */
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
      `Purchases need a development or App Store build. Here, "${product?.title ?? productID}" unlocks for free so you can try it out.`,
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

/** Required by the App Store: restores purchases made with the same Apple Account. */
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
