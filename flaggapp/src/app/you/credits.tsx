import { Stack } from 'expo-router';
import { Text } from 'react-native';

import { Screen, Section } from '@/components/ui';
import { msg, t } from '@/i18n';
import { usePalette } from '@/theme';

const CREDITS: [string, string][] = [
  [msg('Map data'), msg('Boundaries from Natural Earth (naturalearthdata.com), public domain.')],
  [msg('Country flags'), msg('Country and territory flags from hampusborgos/country-flags, sourced from Wikimedia Commons and in the public domain.')],
  [msg('Subdivision flags'), msg('From amckenna41/iso3166-flags and fonttools/region-flags, collections of Wikimedia Commons files. Licences vary per file; a few flags load from Wikimedia Commons via Wikidata.')],
  [msg('More flags'), msg('Flags of Central, Highland and Southwest Papua by Thariqpane, Wikimedia Commons, CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0).')],
  [msg('Disputed territories'), msg("Borders follow Natural Earth's de facto boundaries. Showing a territory or flag is not an endorsement of any claim.")],
];

export default function CreditsScreen() {
  const palette = usePalette();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('Data sources & licences') }} />
      {CREDITS.map(([title, text]) => (
        <Section key={title} header={t(title)}>
          <Text style={{ color: palette.text, fontSize: 15, padding: 16 }}>{t(text)}</Text>
        </Section>
      ))}
    </Screen>
  );
}
