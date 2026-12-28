import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Row, Screen, Section, Separator } from '@/components/ui';
import { LANGUAGES, t, type LanguageSetting } from '@/i18n';
import { useAppStore } from '@/state/store';
import { usePalette } from '@/theme';

/** The app's language: the phone's, or one of its own. It changes on the spot. */
export default function LanguageScreen() {
  const palette = usePalette();
  const chosen = useAppStore((s) => s.language) ?? 'system';
  const setLanguage = useAppStore((s) => s.setLanguage);
  const options: { id: LanguageSetting; title: string }[] = [{ id: 'system', title: t('Same as this device') }, ...LANGUAGES];
  return (
    <Screen>
      <Section footer={t('Display names and league names stay in English, so they look the same to everyone.')}>
        {options.map(({ id, title }, i) => (
          <View key={id} accessible accessibilityRole="radio" accessibilityLabel={title} accessibilityState={{ checked: chosen === id }} onAccessibilityTap={() => setLanguage(id)}>
            {i > 0 && <Separator />}
            <Row
              title={title}
              onPress={() => setLanguage(id)}
              trailing={<Icon name="checkmark" size={16} color={chosen === id ? palette.tint : 'transparent'} />}
            />
          </View>
        ))}
      </Section>
    </Screen>
  );
}
