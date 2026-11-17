import { Platform } from 'react-native';

/**
 * URLs the stores require the app to link to. Host docs/privacy-policy.md and
 * docs/terms-of-use.md (e.g. with GitHub Pages) and update these. On iPhone the terms are
 * Apple's standard licence agreement; Google Play has no standard one, so Android links to
 * the app's own terms.
 */
export const AppLinks = {
  privacyPolicy: 'https://julesherve.github.io/flagapp/privacy-policy',
  termsOfUse: Platform.OS === 'ios'
    ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/'
    : 'https://julesherve.github.io/flagapp/terms-of-use',
  support: 'https://github.com/julesherve/flagapp/issues',
};
