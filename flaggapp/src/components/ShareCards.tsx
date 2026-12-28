import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { t } from '@/i18n';
import { Fonts } from '@/theme';

import { BrandMark } from './Brand';
import { CloseButton } from './SheetButtons';
import { Chip } from './Specimen';
import { Button, Caption, Screen } from './ui';

/** Share images are 4:5, the shape Instagram and Messages show best, saved at 1080 × 1350. */
export const CARD_ASPECT = 1.25;
const OUTPUT_WIDTH = 1080;

export interface ShareCard {
  name: string;
  /** Draws the card at the given width (height = width × CARD_ASPECT). */
  render: (width: number) => ReactNode;
}

/**
 * Pick a design (swipe or tap its name), then share it as an image. Each card is drawn in
 * the app and captured with react-native-view-shot.
 */
export function ShareCardPicker({ cards, title }: { cards: ShareCard[]; title: string }) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - 32, 420);
  const refs = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void Sharing.isAvailableAsync().then(setCanShare);
  }, []);

  const select = (i: number) => {
    setIndex(i);
    scroller.current?.scrollTo({ x: i * (cardWidth + 16), animated: true });
  };

  const share = async () => {
    const view = refs.current[index];
    if (!view) return;
    setBusy(true);
    try {
      // The view-shot types predate React Native's element refs; the ref is a host view.
      const uri = await captureRef(view as never, { format: 'png', quality: 1, result: 'tmpfile', width: OUTPUT_WIDTH, height: OUTPUT_WIDTH * CARD_ASPECT });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: title });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen contentStyle={{ gap: 14 }}>
      <CloseButton />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
        {cards.map((card, i) => (
          <Chip key={card.name} label={card.name} selected={i === index} onPress={() => select(i)} />
        ))}
      </ScrollView>
      <ScrollView
        ref={scroller}
        horizontal
        decelerationRate="fast"
        snapToInterval={cardWidth + 16}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 16, paddingHorizontal: (width - cardWidth) / 2 }}
        style={{ marginHorizontal: -16 }}
        onMomentumScrollEnd={(event) => setIndex(Math.max(0, Math.min(cards.length - 1, Math.round(event.nativeEvent.contentOffset.x / (cardWidth + 16)))))}>
        {cards.map((card, i) => (
          <View
            key={card.name}
            ref={(view) => {
              refs.current[i] = view;
            }}
            collapsable={false}
            style={{ width: cardWidth, height: cardWidth * CARD_ASPECT, borderRadius: 22, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.18)' }}>
            {card.render(cardWidth)}
          </View>
        ))}
      </ScrollView>
      {canShare ? (
        <Button title={t('Share image')} icon="share" busy={busy} onPress={() => void share()} />
      ) : (
        <Caption style={{ textAlign: 'center' }}>{t('Sharing images works in the iPhone app. Here, take a screenshot instead.')}</Caption>
      )}
    </Screen>
  );
}

/** The card's background and padding, scaled to its width. */
export function CardBase({ width, background, children, style }: { width: number; background: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1, backgroundColor: background, padding: width * 0.07 }, style]}>{children}</View>;
}

/** "flag hunter" in the corner of a card. */
export function CardBrand({ width, color, onLight }: {
  width: number;
  color: string;
  /** On Or or another light field: the mark in Sable with Or rings, so it doesn't vanish. */
  onLight?: boolean;
  ring?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: width * 0.025 }}>
      <BrandMark size={width * 0.085} inverse={onLight} />
      <Text style={{ fontFamily: Fonts.bold, fontSize: width * 0.042, color, letterSpacing: -0.3 }}>Flag Hunter</Text>
    </View>
  );
}

/** A mono label over a big value, for card stats. */
export function CardStat({ width, label, value, color, muted }: { width: number; label: string; value: string; color: string; muted: string }) {
  return (
    <View style={{ flex: 1, gap: width * 0.008 }}>
      <Text style={{ fontFamily: Fonts.mono, fontSize: width * 0.026, letterSpacing: 1, color: muted }}>{label}</Text>
      <Text style={{ fontFamily: Fonts.display, fontSize: width * 0.065, color }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

export const cardStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
