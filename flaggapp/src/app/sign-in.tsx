import * as WebBrowser from 'expo-web-browser';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLockup } from '@/components/Brand';
import { SignInSection } from '@/components/SignInSection';
import { t } from '@/i18n';
import { AppLinks } from '@/lib/links';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** The first page without an account, and after signing out: nothing else opens until you sign in. */
export default function SignInScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  // On a new phone most people have no account yet.
  const isNew = useAppStore((s) => s.niches === null);
  const link = (title: string, url: string) => (
    <Pressable onPress={() => void WebBrowser.openBrowserAsync(url)} accessibilityRole="link" hitSlop={10}>
      <Text style={[styles.link, { color: palette.secondaryText }]}>{title}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={[styles.page, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled">
      <BrandLockup size={26} />
      <Text style={[styles.headline, { color: palette.text }]} accessibilityRole="header">{t('Sign in to start hunting.')}</Text>
      <SignInSection initialMode={isNew ? 'create' : 'signIn'} />
      <View style={styles.links}>
        {link(t('Privacy Policy'), AppLinks.privacyPolicy)}
        {link(t('Terms of Use'), AppLinks.termsOfUse)}
        {link(t('Support'), AppLinks.support)}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 16, gap: 20 },
  headline: { fontFamily: Fonts.display, fontSize: 38, lineHeight: 42, letterSpacing: -1.2 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 20 },
  link: { fontFamily: Fonts.semibold, fontSize: 14, textDecorationLine: 'underline' },
});
