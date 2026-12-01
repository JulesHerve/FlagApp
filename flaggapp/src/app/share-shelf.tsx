import { Text, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { CardBase, CardBrand, cardStyles, ShareCardPicker, type ShareCard } from '@/components/ShareCards';
import { DepthBar, DepthTag, LevelTag, LEVEL_TAGS } from '@/components/Specimen';
import { EmptyState } from '@/components/ui';
import { flagDirectory, knownFlags, shelfFlags } from '@/data/directory';
import { shelfDepth } from '@/lib/directory';
import { formatCount, NICHE_INFO, NicheLevel } from '@/lib/niche';
import { nicheSummary } from '@/lib/niches';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures } from '@/theme';

/** The shelf as a choice of shareable images. */
export default function ShareShelfScreen() {
  const shelf = useAppStore((s) => s.favourites);
  const reviews = useAppStore((s) => s.reviews);
  const niches = useAppStore((s) => s.niches) ?? [];
  const collected = shelfFlags(shelf).map(({ flag }) => flag);
  if (collected.length === 0) {
    return <EmptyState icon="shelf" title="No favourites yet" message="Add some flags to your favourites first, then share them." />;
  }
  const { depth, level } = shelfDepth(new Set(collected.map((flag) => flag.a)), flagDirectory);
  // The rarest flags you know (from your answers, not your favourites).
  const rarest = knownFlags(reviews).slice(0, 3);
  const grid = collected.slice(0, 12);
  const count = `${formatCount(collected.length)} flag${collected.length === 1 ? '' : 's'}`;

  const cards: ShareCard[] = [
    {
      name: 'Depth',
      render: (w) => (
        <CardBase width={w} background={Tinctures.sable} style={{ justifyContent: 'space-between' }}>
          <View style={[cardStyles.row, { justifyContent: 'space-between' }]}>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.036, color: Tinctures.grey500 }}>My depth</Text>
            <DepthTag label={NICHE_INFO[level].title} background={level === NicheLevel.VeryNiche ? '#34312E' : LEVEL_TAGS[level].background} color={LEVEL_TAGS[level].text} />
          </View>
          <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.42, lineHeight: w * 0.44, color: '#FFFFFF', letterSpacing: -6 }}>{depth}</Text>
          <View style={{ gap: w * 0.03 }}>
            <DepthBar level={level} color={Tinctures.white} highlight />
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.045, color: '#FFFFFF' }}>{count} in my favourites</Text>
            <Text style={{ fontFamily: Fonts.body, fontSize: w * 0.038, color: Tinctures.grey300 }}>Niches: {nicheSummary(niches)}</Text>
            <View style={[cardStyles.row, { gap: w * 0.02 }]}>
              {rarest.map((flag) => (
                <FlagImage key={flag.a} flag={{ asset: flag.a }} width={w * 0.2} height={w * 0.13} cornerRadius={2} />
              ))}
            </View>
          </View>
          <CardBrand width={w} color="#FFFFFF" />
        </CardBase>
      ),
    },
    {
      name: 'Favourites',
      render: (w) => {
        const tile = (w * 0.86 - w * 0.03 * 3) / 4;
        return (
          <CardBase width={w} background={Tinctures.field} style={{ justifyContent: 'space-between' }}>
            <View>
              <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.1, color: Tinctures.sable, letterSpacing: -1 }}>My favourites</Text>
              <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.036, color: Tinctures.grey700 }}>{`${count} · depth ${depth}`}</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: w * 0.03 }}>
              {grid.map((flag) => (
                <View key={flag.a} style={{ width: tile, height: tile * 0.75, backgroundColor: '#FFFFFF', borderRadius: w * 0.02, alignItems: 'center', justifyContent: 'center' }}>
                  <FlagImage flag={{ asset: flag.a }} width={tile - w * 0.03} height={tile * 0.75 - w * 0.03} cornerRadius={1} />
                </View>
              ))}
            </View>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.04, color: Tinctures.sable }}>
              {collected.length > grid.length ? `+ ${formatCount(collected.length - grid.length)} more. ` : ''}How deep can you go?
            </Text>
            <CardBrand width={w} color={Tinctures.sable} />
          </CardBase>
        );
      },
    },
    ...(rarest.length === 0 ? [] : [{
      name: 'Rarest I know',
      render: (w: number) => (
        <CardBase width={w} background={Tinctures.gules} style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.1, lineHeight: w * 0.115, color: Tinctures.sable, letterSpacing: -1 }}>
            The rarest flags{'\n'}<Text style={{ backgroundColor: Tinctures.white }}> I know. </Text>
          </Text>
          <View style={{ gap: w * 0.035 }}>
            {rarest.map((flag, i) => (
              <View key={flag.a} style={[cardStyles.row, { gap: w * 0.04, backgroundColor: '#FFFFFF', borderRadius: w * 0.03, padding: w * 0.025 }]}>
                <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.06, color: Tinctures.sable, width: w * 0.06 }}>{i + 1}</Text>
                <FlagImage flag={{ asset: flag.a }} width={w * 0.2} height={w * 0.13} cornerRadius={0} mat={2} />
                <View style={{ flex: 1, gap: w * 0.01 }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: w * 0.045, color: Tinctures.sable }} numberOfLines={1}>{flag.n}</Text>
                  <LevelTag score={flag.s} size="small" />
                </View>
              </View>
            ))}
          </View>
          <CardBrand width={w} color={Tinctures.sable} onLight />
        </CardBase>
      ),
    }]),
  ];

  return <ShareCardPicker cards={cards} title="My Flag Hunter favourites" />;
}
