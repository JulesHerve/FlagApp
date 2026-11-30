import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { ModeIcon } from '@/components/QuizParts';
import { Button, EmptyState, Screen, Section, SegmentedControl, Separator, ToggleRow } from '@/components/ui';
import { CloseButton } from '@/components/SheetButtons';
import { loadPack } from '@/data/catalog';
import { defaultQuizConfig, GAME_MODE_INFO, gameModesFor, type GameMode, type QuizConfig } from '@/lib/quiz';
import { nativeChrome } from '@/lib/nativeChrome';
import { useFavouriteIDs } from '@/state/hooks';
import { useLaunch } from '@/state/launch';
import { Fonts, usePalette } from '@/theme';

/** Choose the game mode and length before a quiz. */
export default function QuizSetupScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ packId: string; mode?: GameMode; favourites?: string }>();
  const pack = loadPack(params.packId);
  const favouriteIDs = useFavouriteIDs(params.packId);
  const [config, setConfig] = useState<QuizConfig>(() =>
    defaultQuizConfig({ mode: params.mode ?? 'flagToName', favouritesOnly: params.favourites === '1' }),
  );
  if (!pack) return <EmptyState icon="info" title="Pack unavailable" message="This pack couldn't be loaded." />;

  const update = (changes: Partial<QuizConfig>) => setConfig((current) => ({ ...current, ...changes }));
  const favouritesOnly = config.favouritesOnly && favouriteIDs.size > 0;

  const start = () => {
    const favourites = pack.regions.filter((region) => favouriteIDs.has(region.id));
    const regions = favouritesOnly && favourites.length > 0 ? favourites : pack.regions;
    useLaunch.setState({ quiz: { pack, config: { ...config, favouritesOnly }, regions } });
    router.replace('/quiz');
  };

  return (
    <Screen>
      <CloseButton label="Cancel" />
      <Stack.Screen
        options={nativeChrome ? { title: pack.title } : {
          title: pack.title,
          headerLeft: () => (
            <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={10}>
              <Text style={{ color: palette.link, fontFamily: Fonts.semibold, fontSize: 17 }}>Cancel</Text>
            </Pressable>
          ),
        }}
      />
      <Section header="Game mode">
        {gameModesFor(pack).map((mode, i) => {
          const selected = config.mode === mode;
          return (
            <View key={mode}>
              {i > 0 && <Separator />}
              <Pressable
                onPress={() => update({ mode })}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: pressed ? palette.fill : 'transparent' })}>
                <ModeIcon mode={mode} icon={GAME_MODE_INFO[mode].icon} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.text, fontFamily: Fonts.semibold, fontSize: 17 }}>{GAME_MODE_INFO[mode].title}</Text>
                  <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 13 }}>{GAME_MODE_INFO[mode].subtitle}</Text>
                </View>
                {selected && <Icon name="checkmarkCircle" size={20} color={palette.tint} />}
              </Pressable>
            </View>
          );
        })}
      </Section>

      <Section header="Length" footer="Flags that are due for review come first, then new ones, easiest first.">
        <ToggleRow title="60-second sprint" value={config.isSprint} onValueChange={(isSprint) => update({ isSprint })} />
        {!config.isSprint && (
          <>
            <Separator />
            <View style={{ padding: 12 }}>
              <SegmentedControl
                options={[{ value: '10', label: '10' }, { value: '20', label: '20' }, { value: 'all', label: `All ${pack.regions.length}` }]}
                value={config.questionCount == null ? 'all' : String(config.questionCount)}
                onChange={(value) => update({ questionCount: value === 'all' ? null : Number(value) })}
              />
            </View>
            <Separator />
            <ToggleRow title="Repeat mistakes at the end" value={config.retryMistakes} onValueChange={(retryMistakes) => update({ retryMistakes })} />
          </>
        )}
      </Section>

      <Section footer={favouriteIDs.size === 0 ? 'Add flags from this pack to your favourites to practise just those.' : undefined}>
        <ToggleRow
          title={`Favourites only (${favouriteIDs.size})`}
          value={favouritesOnly}
          onValueChange={(value) => update({ favouritesOnly: value })}
          disabled={favouriteIDs.size === 0}
        />
      </Section>

      <Button title="Start" icon="flag" onPress={start} />
    </Screen>
  );
}
