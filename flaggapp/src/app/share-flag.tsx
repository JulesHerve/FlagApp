import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { ColourFieldPoster } from '@/components/ColourField';
import { FlagImage } from '@/components/FlagImage';
import { CardBase, CardBrand, cardStyles, ShareCardPicker, type ShareCard } from '@/components/ShareCards';
import { DepthBar, LevelTag } from '@/components/Specimen';
import { EmptyState } from '@/components/ui';
import { catalog, findRegion, loadPack } from '@/data/catalog';
import { flagShape, flagSignatures, flagTone } from '@/data/directory';
import { t } from '@/i18n';
import { dexNumber } from '@/lib/directory';
import { formatCount, levelForScore, NICHE_INFO } from '@/lib/niche';
import { flagRatio, placeOf, tincturesOf } from '@/lib/specimen';
import { Fonts, Tinctures } from '@/theme';

/** A flag as a choice of shareable images, each with its stats. */
export default function ShareFlagScreen() {
  const { packId, regionId } = useLocalSearchParams<{ packId: string; regionId: string }>();
  const pack = loadPack(packId);
  const region = findRegion(packId, regionId);
  if (!pack || !region) return <EmptyState icon="info" title={t('Flag not found')} message={t('This flag couldn\'t be loaded.')} />;

  const asset = region.flag.asset;
  const place = placeOf(pack.title, pack.english);
  const placeLine = [place.kind, place.country].filter(Boolean).join(' · ');
  const depth = Math.round(region.niche ?? 0);
  const level = levelForScore(depth);
  const levelTitle = NICHE_INFO[level].title;
  const shape = asset ? flagShape(asset) : undefined;
  const ratio = shape ? flagRatio(shape[0], shape[1]) : '–';
  const rank = region.nicheRank ?? null;
  const total = catalog.rankedFlags ?? 0;
  const number = dexNumber({ k: rank ?? 0 }).toUpperCase();
  const signature = asset ? flagSignatures(asset) : null;
  const tinctures = signature ? tincturesOf(signature) : [];
  const tone = flagTone(asset);
  // Share of ranked flags that are better known than this one.
  const percentile = rank && total ? Math.min(99, Math.max(1, Math.round((rank / total) * 100))) : null;

  const cards: ShareCard[] = [
    {
      name: t('Specimen'),
      render: (w) => (
        <ColourFieldPoster
          flag={region.flag}
          name={region.name}
          place={placeLine}
          number={rank ? number : undefined}
          score={depth}
          percentile={percentile}
          width={w}
          style={{ flex: 1, borderRadius: 0, justifyContent: 'space-between' }}
          footer={
            <View style={{ marginTop: w * 0.05 }}>
              <CardBrand width={w} color={tone.text === 'white' ? '#FFFFFF' : Tinctures.sable} onLight={tone.text !== 'white'} />
            </View>
          }
        />
      ),
    },
    {
      name: t('Poster'),
      render: (w) => (
        <CardBase width={w} background={Tinctures.gules} style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.105, lineHeight: w * 0.115, color: Tinctures.sable, letterSpacing: -1.5 }}>
            {t('Can you name|this flag?')}{'\n'}<Text style={{ backgroundColor: Tinctures.white }}> {t('this flag?')} </Text>
          </Text>
          <View style={{ alignItems: 'center' }}>
            <FlagImage flag={region.flag} width={w * 0.78} height={w * 0.5} cornerRadius={3} />
          </View>
          <View style={{ gap: w * 0.015 }}>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.034, color: Tinctures.grey700 }}>{t('It’s {name}', { name: region.name })}</Text>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.045, color: Tinctures.sable }}>{rank
              ? t('{level} · depth {depth} · #{rank} of {total}', { level: levelTitle, depth, rank: formatCount(rank), total: formatCount(total) })
              : t('{level} · depth {depth}', { level: levelTitle, depth })}</Text>
          </View>
          <CardBrand width={w} color={Tinctures.sable} onLight />
        </CardBase>
      ),
    },
    {
      name: t('Catalogue'),
      render: (w) => (
        <CardBase width={w} background={Tinctures.sable} style={{ justifyContent: 'space-between' }}>
          <View style={[cardStyles.row, { justifyContent: 'space-between' }]}>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#A0A3AA', letterSpacing: 1 }}>{t('FLAG HUNTER · CATALOGUE')}</Text>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#FFFFFF', letterSpacing: 1 }}>{number}</Text>
          </View>
          <View style={{ alignItems: 'center', padding: w * 0.03, borderWidth: 1, borderColor: '#3A3C42', borderRadius: w * 0.03 }}>
            <FlagImage flag={region.flag} width={w * 0.7} height={w * 0.42} cornerRadius={2} />
          </View>
          <View style={{ gap: w * 0.01 }}>
            <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.09, color: '#FFFFFF', letterSpacing: -1 }} numberOfLines={1} adjustsFontSizeToFit>{region.name}</Text>
            <Text style={{ fontFamily: Fonts.body, fontSize: w * 0.036, color: '#A0A3AA' }}>{placeLine}</Text>
          </View>
          <View style={{ gap: w * 0.018 }}>
            {[
              [t('Depth').toUpperCase(), `${depth} / 100 · ${levelTitle.toUpperCase()}`],
              [t('Ratio').toUpperCase(), ratio],
              [t('Rank').toUpperCase(), rank ? t('#{rank} of {total}', { rank: formatCount(rank), total: formatCount(total) }).toUpperCase() : '–'],
            ].map(([label, value]) => (
              <View key={label} style={[cardStyles.row, { borderBottomWidth: 1, borderColor: '#2E3035', paddingBottom: w * 0.012 }]}>
                <Text style={{ flex: 1, fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#A0A3AA', letterSpacing: 1 }}>{label}</Text>
                <Text style={{ fontFamily: Fonts.monoBold, fontSize: w * 0.032, color: '#FFFFFF' }}>{value}</Text>
              </View>
            ))}
            <View style={[cardStyles.row, { gap: w * 0.02 }]}>
              <Text style={{ flex: 1, fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#A0A3AA', }}>{t('Tinctures')}</Text>
              {tinctures.slice(0, 4).map((t) => (
                <View key={t.name} style={[cardStyles.row, { gap: w * 0.01 }]}>
                  <View style={{ width: w * 0.032, height: w * 0.032, borderRadius: w * 0.016, backgroundColor: t.swatch, borderWidth: 1, borderColor: '#5F626A' }} />
                  <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.03, color: '#FFFFFF' }}>{t.name}</Text>
                </View>
              ))}
            </View>
          </View>
          <CardBrand width={w} color="#FFFFFF" />
        </CardBase>
      ),
    },
    {
      name: t('Rarity'),
      render: (w) => (
        <CardBase width={w} background={Tinctures.paper} style={{ justifyContent: 'space-between' }}>
          <View style={{ gap: w * 0.02 }}>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.036, color: Tinctures.grey700 }}>{t('How niche is it?')}</Text>
            <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.15, color: Tinctures.sable, letterSpacing: -2, lineHeight: w * 0.15 }}>
              {percentile != null ? `${percentile}%` : `${depth}`}
            </Text>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.045, color: Tinctures.sable }}>
              {percentile != null ? t('of all flags are better known than this one.') : t('out of 100 on the depth scale.')}
            </Text>
          </View>
          <View style={[cardStyles.row, { gap: w * 0.04 }]}>
            <FlagImage flag={region.flag} width={w * 0.38} height={w * 0.26} cornerRadius={2} />
            <View style={{ flex: 1, gap: w * 0.015 }}>
              <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.06, color: Tinctures.sable }} numberOfLines={2}>{region.name}</Text>
              <LevelTag score={depth} size="small" />
            </View>
          </View>
          <DepthBar level={level} color={Tinctures.sable} />
          <CardBrand width={w} color={Tinctures.sable} />
        </CardBase>
      ),
    },
  ];

  return <ShareCardPicker cards={cards} title={t('{name} on Flag Hunter', { name: region.name })} />;
}
