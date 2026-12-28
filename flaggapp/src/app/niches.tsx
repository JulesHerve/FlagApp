import { nativeChrome } from '@/lib/nativeChrome';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { NichePicker } from '@/components/NichePicker';
import { Caption, Screen } from '@/components/ui';
import { DoneButton } from '@/components/SheetButtons';
import { t } from '@/i18n';
import { useAppStore } from '@/state/store';
import { Fonts, usePalette } from '@/theme';

/** Change the niches picked on first launch. */
export default function NichesScreen() {
  const palette = usePalette();
  const saved = useAppStore((s) => s.niches);
  const setNiches = useAppStore((s) => s.setNiches);
  const [selected, setSelected] = useState<string[]>(saved ?? []);

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <DoneButton
        disabled={selected.length === 0}
        onPress={() => {
          setNiches(selected);
          router.back();
        }}
      />
      <Stack.Screen
        options={nativeChrome ? {} : {
          headerRight: () => (
            <Pressable
              onPress={() => {
                setNiches(selected);
                router.back();
              }}
              disabled={selected.length === 0}
              accessibilityRole="button"
              hitSlop={10}>
              <Text style={{ fontFamily: Fonts.semibold, fontSize: 17, color: selected.length === 0 ? palette.secondaryText : palette.link }}>{t('Done')}</Text>
            </Pressable>
          ),
        }}
      />
      <Caption>{t('Today’s “From your niches” row picks flags from these.')}</Caption>
      <NichePicker selected={selected} onChange={setSelected} />
    </Screen>
  );
}
