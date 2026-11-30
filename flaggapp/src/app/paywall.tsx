import * as WebBrowser from 'expo-web-browser';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrandMark } from '@/components/Brand';
import { Icon } from '@/components/Icon';
import { NicheBadge } from '@/components/NicheViews';
import { Display } from '@/components/Specimen';
import { Button } from '@/components/ui';
import { CloseButton } from '@/components/SheetButtons';
import { availableEntries } from '@/data/catalog';
import { AppLinks } from '@/lib/links';
import { phoneApp, storeAccount } from '@/lib/platform';
import { formatCount, levelFromNumber } from '@/lib/niche';
import { nativeChrome } from '@/lib/nativeChrome';
import { showMessage } from '@/services/dialogs';
import { clearPurchaseError, isLevelUnlocked, NICHE_UPGRADE_PRODUCT_ID, productForTier, purchase, restorePurchases, TIERS, tierForLevel, usePurchases, type Tier } from '@/services/purchases';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** Three tiers: Free, Uncommon and Niche (which includes Uncommon). One-off purchases. */
export default function PaywallScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ level?: string }>();
  const wanted = params.level ? tierForLevel(levelFromNumber(Number(params.level))) : null;
  const owned = useAppStore((s) => s.ownedProducts);
  const mode = usePurchases((s) => s.mode);
  const errorMessage = usePurchases((s) => s.errorMessage);
  const [restoring, setRestoring] = useState(false);
  const restore = async () => {
    setRestoring(true);
    try {
      await restorePurchases();
    } finally {
      setRestoring(false);
    }
  };

  // Close once the tier the user wanted is unlocked.
  const unlockedWanted = wanted != null && wanted.productID != null && isLevelUnlocked(wanted.levels[0], owned);
  useEffect(() => {
    if (unlockedWanted && router.canGoBack()) router.back();
  }, [unlockedWanted]);

  useEffect(() => {
    if (errorMessage) {
      showMessage('Purchase problem', errorMessage);
      clearPurchaseError();
    }
  }, [errorMessage]);

  return (
    <ScrollView contentContainerStyle={styles.page} style={{ backgroundColor: palette.background }}>
      <Stack.Screen
        options={nativeChrome ? {} : {
          headerLeft: () => (
            <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={10}>
              <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 17 }}>Close</Text>
            </Pressable>
          ),
        }}
      />
      <CloseButton />
      <View style={{ alignItems: 'center', gap: 10 }}>
        <BrandMark size={72} tile />
        <Display style={{ textAlign: 'center' }}>How deep can you go?</Display>
        <Text style={{ color: palette.secondaryText, textAlign: 'center', fontFamily: Fonts.body, fontSize: 16 }}>
          Pay once, keep it forever. No subscription.
        </Text>
      </View>

      {mode === 'test' && (
        <View style={[styles.testBanner, { backgroundColor: `${palette.warning}26` }]}>
          <Icon name="info" size={16} color={palette.warning} />
          <Text style={{ color: palette.text, fontFamily: Fonts.body, fontSize: 13, flex: 1 }}>
            Test store: real purchases need {phoneApp}. Here, tiers unlock for free.
          </Text>
        </View>
      )}

      {TIERS.map((tier) => (
        <TierCard key={tier.id} tier={tier} highlighted={tier.id === wanted?.id} owned={owned} />
      ))}

      <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 12, textAlign: 'center' }}>
        Payment is charged to your {storeAccount}. The daily challenge and the flag of the day are always free.
      </Text>
      <Button title="Restore purchases" icon="reset" kind="plain" busy={restoring} onPress={() => void restore()} />
      <View style={[styles.inline, { justifyContent: 'center', gap: 20 }]}>
        <Pressable onPress={() => void WebBrowser.openBrowserAsync(AppLinks.privacyPolicy)} accessibilityRole="link" hitSlop={8}>
          <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 13 }}>Privacy Policy</Text>
        </Pressable>
        <Pressable onPress={() => void WebBrowser.openBrowserAsync(AppLinks.termsOfUse)} accessibilityRole="link" hitSlop={8}>
          <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 13 }}>Terms of Use</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function TierCard({ tier, highlighted, owned }: { tier: Tier; highlighted: boolean; owned: string[] }) {
  const palette = usePalette();
  const entries = tier.levels.flatMap((level) => availableEntries(level));
  const flags = entries.reduce((sum, entry) => sum + (entry.regionCount ?? 0), 0);
  const unlocked = tier.levels.every((level) => isLevelUnlocked(level, owned));
  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: highlighted ? palette.tint : 'transparent' }]}>
      <View style={styles.inline}>
        <Text style={{ color: palette.text, fontFamily: Fonts.display, fontSize: 24, flex: 1 }}>{tier.title}</Text>
        {tier.levels.map((level) => (
          <NicheBadge key={level} level={level} compact />
        ))}
      </View>
      <Text style={{ color: palette.text, fontFamily: Fonts.body, fontSize: 15 }}>{tier.tagline}</Text>
      <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 11 }}>
        {`${entries.length} PACKS · ${formatCount(flags)} FLAGS`}
      </Text>
      {tier.productID == null ? (
        <View style={styles.inline}>
          <Icon name="gift" size={16} color={palette.success} />
          <Text style={{ color: palette.success, fontFamily: Fonts.semibold }}>Free</Text>
        </View>
      ) : unlocked ? (
        <View style={styles.inline}>
          <Icon name="seal" size={16} color={palette.success} />
          <Text style={{ color: palette.success, fontFamily: Fonts.semibold }}>Unlocked</Text>
        </View>
      ) : (
        <>
          {productForTier(tier, owned) === NICHE_UPGRADE_PRODUCT_ID && (
            <Text style={{ color: palette.success, fontFamily: Fonts.semibold, fontSize: 13 }}>
              You own Uncommon, so you only pay the difference.
            </Text>
          )}
          <PurchaseButton productID={productForTier(tier, owned) ?? tier.productID} prominent={highlighted || tier.id === 'niche'} />
        </>
      )}
    </View>
  );
}

function PurchaseButton({ productID, prominent }: { productID: string; prominent?: boolean }) {
  const product = usePurchases((s) => s.products[productID]);
  const purchasingID = usePurchases((s) => s.purchasingID);
  return (
    <Button
      title={product ? `${productID === NICHE_UPGRADE_PRODUCT_ID ? 'Upgrade' : 'Unlock'} for ${product.displayPrice}` : 'Unavailable right now'}
      kind={prominent ? 'prominent' : 'bordered'}
      busy={purchasingID === productID}
      disabled={!product || purchasingID != null}
      onPress={() => void purchase(productID)}
    />
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 48 },
  card: { borderRadius: 20, padding: 16, gap: 10, borderWidth: 2 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  testBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 18 },
});
