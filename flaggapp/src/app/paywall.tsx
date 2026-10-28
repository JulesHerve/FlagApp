import * as WebBrowser from 'expo-web-browser';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { showMessage } from '@/services/dialogs';
import { Icon } from '@/components/Icon';
import { NicheMeter } from '@/components/NicheViews';
import { Button } from '@/components/ui';
import { availableEntries } from '@/data/catalog';
import { AppLinks } from '@/lib/links';
import { formatCount, levelFromNumber, NICHE_INFO, NICHE_LEVELS, NicheLevel } from '@/lib/niche';
import {
  clearPurchaseError, EVERYTHING_PRODUCT_ID, isLevelUnlocked, productIDForLevel, purchase,
  restorePurchases, usePurchases,
} from '@/services/purchases';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';


/**
 * The nicheness ladder: each level is its own purchase, more niche (and pricier) than the
 * last, or "Everything" unlocks them all.
 */
export default function PaywallScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ level?: string }>();
  const highlighted = params.level ? levelFromNumber(Number(params.level)) : null;
  const owned = useAppStore((s) => s.ownedProducts);
  const mode = usePurchases((s) => s.mode);
  const errorMessage = usePurchases((s) => s.errorMessage);
  const ownsEverything = NICHE_LEVELS.every((level) => isLevelUnlocked(level, owned));

  // Close once the level the user wanted is unlocked.
  const unlockedHighlighted = highlighted != null && highlighted !== NicheLevel.Mainstream && isLevelUnlocked(highlighted, owned);
  useEffect(() => {
    if (unlockedHighlighted && router.canGoBack()) router.back();
  }, [unlockedHighlighted]);

  useEffect(() => {
    if (errorMessage) {
      showMessage('Purchase problem', errorMessage);
      clearPurchaseError();
    }
  }, [errorMessage]);

  return (
    <ScrollView contentContainerStyle={styles.page} style={{ backgroundColor: palette.background }}>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={10}>
              <Text style={{ color: palette.tint, fontSize: 17 }}>Close</Text>
            </Pressable>
          ),
        }}
      />
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Icon name="sparkleMagnifier" size={52} color={NICHE_INFO[NicheLevel.UltraNiche].color} />
        <Text style={[styles.title, { color: palette.text }]}>How niche can you go?</Text>
        <Text style={{ color: palette.secondaryText, textAlign: 'center', fontSize: 16 }}>
          Every level is more niche than the last. Unlock one at a time, or everything at once. No subscription.
        </Text>
      </View>

      {mode === 'test' && (
        <View style={[styles.testBanner, { backgroundColor: `${palette.warning}26` }]}>
          <Icon name="info" size={16} color={palette.warning} />
          <Text style={{ color: palette.text, fontSize: 13, flex: 1 }}>
            Test store: real purchases need a development or App Store build. Here, levels unlock for free.
          </Text>
        </View>
      )}

      {NICHE_LEVELS.map((level) => (
        <LevelCard key={level} level={level} highlighted={level === highlighted} owned={owned} />
      ))}

      <View style={[styles.card, { backgroundColor: palette.card }]}>
        <View style={styles.inline}>
          <Icon name="crown" size={20} color="#E0A800" />
          <Text style={{ color: palette.text, fontSize: 18, fontWeight: '700', flex: 1 }}>Everything</Text>
          {ownsEverything && <Icon name="seal" size={20} color={palette.success} />}
        </View>
        <Text style={{ color: palette.secondaryText }}>Every level, from Off the Beaten Track to Ultra Niche, plus every pack added later.</Text>
        {!ownsEverything && <PurchaseButton productID={EVERYTHING_PRODUCT_ID} prominent />}
      </View>

      {!ownsEverything && mode === 'store' && (
        <Button title="Restore Purchases" kind="plain" onPress={() => void restorePurchases()} />
      )}

      <Text style={{ color: palette.secondaryText, fontSize: 12, textAlign: 'center' }}>
        Payment is charged to your Apple Account or Google Play account. Mainstream packs, the daily challenge and the flag of the day stay free.
      </Text>
      <View style={[styles.inline, { justifyContent: 'center', gap: 20 }]}>
        <Pressable onPress={() => void WebBrowser.openBrowserAsync(AppLinks.privacyPolicy)} accessibilityRole="link">
          <Text style={{ color: palette.tint, fontSize: 13 }}>Privacy Policy</Text>
        </Pressable>
        <Pressable onPress={() => void WebBrowser.openBrowserAsync(AppLinks.termsOfUse)} accessibilityRole="link">
          <Text style={{ color: palette.tint, fontSize: 13 }}>Terms of Use</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

/** One rung of the ladder. */
function LevelCard({ level, highlighted, owned }: { level: NicheLevel; highlighted: boolean; owned: string[] }) {
  const palette = usePalette();
  const info = NICHE_INFO[level];
  const entries = availableEntries(level);
  const flags = entries.reduce((sum, entry) => sum + (entry.regionCount ?? 0), 0);
  const productID = productIDForLevel(level);
  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: highlighted ? info.color : 'transparent' }]}>
      <View style={styles.inline}>
        <Icon name={info.icon} size={18} color={info.color} />
        <Text style={{ color: info.color, fontSize: 17, fontWeight: '700', flex: 1 }}>{info.title}</Text>
        <NicheMeter level={level} />
      </View>
      <Text style={{ color: palette.text, fontSize: 15 }}>{info.tagline}</Text>
      <Text style={{ color: palette.secondaryText, fontSize: 12 }}>
        {entries.length} pack{entries.length === 1 ? '' : 's'} · {formatCount(flags)} flags
      </Text>
      {productID == null ? (
        <View style={styles.inline}>
          <Icon name="gift" size={16} color={palette.success} />
          <Text style={{ color: palette.success, fontWeight: '600' }}>Free</Text>
        </View>
      ) : isLevelUnlocked(level, owned) ? (
        <View style={styles.inline}>
          <Icon name="seal" size={16} color={palette.success} />
          <Text style={{ color: palette.success, fontWeight: '600' }}>Unlocked</Text>
        </View>
      ) : (
        <PurchaseButton productID={productID} prominent={highlighted} />
      )}
    </View>
  );
}

function PurchaseButton({ productID, prominent }: { productID: string; prominent?: boolean }) {
  const product = usePurchases((s) => s.products[productID]);
  const purchasingID = usePurchases((s) => s.purchasingID);
  return (
    <Button
      title={product ? `Unlock for ${product.displayPrice}` : 'Unavailable right now'}
      kind={prominent ? 'prominent' : 'bordered'}
      size="small"
      busy={purchasingID === productID}
      disabled={!product || purchasingID != null}
      onPress={() => void purchase(productID)}
    />
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
  card: { borderRadius: 16, padding: 16, gap: 8, borderWidth: 2 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  testBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12 },
});
