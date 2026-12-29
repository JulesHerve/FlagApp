import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { ModeIcon } from '@/components/QuizParts';
import { Button, EmptyState, Screen, Section, SegmentedControl, Separator, ToggleRow } from '@/components/ui';
import { closeScreen } from '@/components/navigation';
import { CloseButton } from '@/components/SheetButtons';
import { loadPack } from '@/data/catalog';
import { t } from '@/i18n';
import { defaultQuizConfig, GAME_MODE_INFO, gameModesFor, type GameMode, type QuizConfig } from '@/lib/quiz';
import { nativeChrome } from '@/lib/nativeChrome';
import { useLaunch } from '@/state/launch';
import { Fonts, usePalette } from '@/theme';

const FLASHCARDS = { get title() { return t('Flashcards'); }, get subtitle() { return t('Study at your own pace, then rate yourself'); }, icon: 'cards' };

/** The Learn menu for a pack: flashcards or a game mode, and the length of a game. */
export default function QuizSetupScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ packId: string; mode?: GameMode }>();
  const pack = loadPack(params.packId);
  const [studying, setStudying] = useState(false);
  const [config, setConfig] = useState<QuizConfig>(() =>
    defaultQuizConfig({ mode: params.mode ?? 'flagToName', questionCount: null, retryMistakes: false }),
  );
  if (!pack) return <EmptyState icon="info" title={t('Pack unavailable')} message={t('This pack couldn\'t be loaded.')} />;

  const update = (changes: Partial<QuizConfig>) => setConfig((current) => ({ ...current, ...changes }));

  const start = () => {
    if (studying) {
      useLaunch.setState({ study: { pack, regions: pack.regions } });
      router.replace('/study');
      return;
    }
    useLaunch.setState({ quiz: { pack, config, regions: pack.regions } });
    router.replace('/quiz');
  };
  const options = [
    { id: 'study' as const, ...FLASHCARDS },
    ...gameModesFor(pack).map((mode) => ({ id: mode, ...GAME_MODE_INFO[mode] })),
  ];

  return (
    <>
    <Screen contentStyle={{ paddingTop: 12, paddingBottom: 12 }}>
      <CloseButton label={t('Cancel')} />
      <Stack.Screen
        options={nativeChrome ? { title: pack.title } : {
          title: pack.title,
          headerLeft: () => (
            <Pressable onPress={closeScreen} accessibilityRole="button" hitSlop={10}>
              <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 17 }}>{t('Cancel')}</Text>
            </Pressable>
          ),
        }}
      />
      <Section header={t('How do you want to learn?')}>
        {options.map((option, i) => {
          const selected = option.id === 'study' ? studying : !studying && config.mode === option.id;
          return (
            <View key={option.id}>
              {i > 0 && <Separator />}
              <Pressable
                onPress={() => {
                  if (option.id === 'study') setStudying(true);
                  else {
                    setStudying(false);
                    update({ mode: option.id });
                  }
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: pressed ? palette.fill : 'transparent' })}>
                <ModeIcon mode={option.id === 'study' ? 'flagToName' : option.id} icon={option.icon} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.text, fontFamily: Fonts.semibold, fontSize: 17 }}>{option.title}</Text>
                  <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 13 }}>{option.subtitle}</Text>
                </View>
                {selected && <Icon name="checkmarkCircle" size={20} color={palette.tint} />}
              </Pressable>
            </View>
          );
        })}
      </Section>

      {!studying && <Section header={t('Length')} footer={t('Flags that are due for review come first, then new ones, easiest first.')}>
        <ToggleRow title={t('60-second sprint')} value={config.isSprint} onValueChange={(isSprint) => update({ isSprint })} />
        {!config.isSprint && (
          <>
            <Separator />
            <View style={{ padding: 12 }}>
              <SegmentedControl
                options={[{ value: '10', label: '10' }, { value: '20', label: '20' }, { value: 'all', label: t('All {count}', { count: pack.regions.length }) }]}
                value={config.questionCount == null ? 'all' : String(config.questionCount)}
                onChange={(value) => update({ questionCount: value === 'all' ? null : Number(value) })}
              />
            </View>
            <Separator />
            <ToggleRow title={t('Repeat mistakes at the end')} value={config.retryMistakes} onValueChange={(retryMistakes) => update({ retryMistakes })} />
          </>
        )}
      </Section>}

    </Screen>
    {/* Below the page rather than at its end, so there's never any scrolling to reach it. */}
    <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 16), backgroundColor: palette.background }}>
      <Button title={t('Start')} icon="flag" onPress={start} />
    </View>
    </>
  );
}
