import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { FlagImage } from '@/components/FlagImage';
import { CardBase, CardBrand, CardStat, cardStyles, ShareCardPicker, type ShareCard } from '@/components/ShareCards';
import { DepthBar, DepthTag, LevelTag, PoleFlag } from '@/components/Specimen';
import { EmptyState } from '@/components/ui';
import { catalog, findRegion, loadPack } from '@/data/catalog';
import { flagShape, flagSignatures } from '@/data/directory';
import { dexNumber } from '@/lib/directory';
import { formatCount, levelForScore, NICHE_INFO } from '@/lib/niche';
import { flagRatio, placeOf, tincturesOf } from '@/lib/specimen';
import { Fonts, Tinctures } from '@/theme';

/** A flag as a choice of shareable images, each with its stats. */
export default function ShareFlagScreen() {
  const { packId, regionId } = useLocalSearchParams<{ packId: string; regionId: string }>();
  const pack = loadPack(packId);
  const region = findRegion(packId, regionId);
  if (!pack || !region) return <EmptyState icon="info" title="Flag not found" message="This flag couldn't be loaded." />;

  const asset = region.flag.asset;
  const place = placeOf(pack.title);
  const placeLine = [place.kind, place.country].filter(Boolean).join(' · ');
  const depth = Math.round(region.niche ?? 0);
  const level = levelForScore(depth);
  const levelTitle = NICHE_INFO[level].title;
  const shape = asset ? flagShape(asset) : undefined;
  const ratio = shape ? flagRatio(shape[0], shape[1]) : '–';
  const rank = region.nicheRank ?? null;
  const total = catalog.rankedFlags ?? 0;
  const number = rank ? dexNumber({ k: rank }).toUpperCase() : 'NO. ----';
  const signature = asset ? flagSignatures(asset) : null;
  const tinctures = signature ? tincturesOf(signature) : [];
  // Share of ranked flags that are better known than this one.
  const percentile = rank && total ? Math.min(99, Math.max(1, Math.round((rank / total) * 100))) : null;

  const cards: ShareCard[] = [
    {
      name: 'Specimen',
      render: (w) => (
        <CardBase width={w} background={Tinctures.field}>
          <View style={[cardStyles.row, { justifyContent: 'space-between' }]}>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#5F626A', letterSpacing: 1 }}>{number}</Text>
            <DepthTag label={`Depth ${depth}`} />
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Tinctures.argent, borderRadius: w * 0.05, marginVertical: w * 0.04 }}>
            <PoleFlag asset={region.flag} width={w * 0.7} height={w * 0.5} />
            <View style={{ position: 'absolute', left: w * 0.04, bottom: w * 0.04 }}>
              <LevelTag score={depth} />
            </View>
          </View>
          <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.1, color: Tinctures.sable, letterSpacing: -1 }} numberOfLines={1} adjustsFontSizeToFit>{region.name}</Text>
          <Text style={{ fontFamily: Fonts.body, fontSize: w * 0.038, color: '#5F626A', marginBottom: w * 0.04 }}>{placeLine}</Text>
          <View style={[cardStyles.row, { gap: w * 0.03, borderTopWidth: 1, borderColor: '#C9CBD0', paddingTop: w * 0.03, marginBottom: w * 0.05 }]}>
            <CardStat width={w} label="DEPTH" value={String(depth)} color={Tinctures.sable} muted="#5F626A" />
            <CardStat width={w} label="RATIO" value={ratio} color={Tinctures.sable} muted="#5F626A" />
            <CardStat width={w} label="RANK" value={rank ? `#${formatCount(rank)}` : '–'} color={Tinctures.sable} muted="#5F626A" />
          </View>
          <CardBrand width={w} color={Tinctures.sable} />
        </CardBase>
      ),
    },
    {
      name: 'Poster',
      render: (w) => (
        <CardBase width={w} background={Tinctures.gules} style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.105, lineHeight: w * 0.11, color: '#FFFFFF', letterSpacing: -1.5 }}>
            Can you name{'\n'}<Text style={{ color: Tinctures.sable }}>this flag?</Text>
          </Text>
          <View style={{ alignItems: 'center' }}>
            <FlagImage flag={region.flag} width={w * 0.78} height={w * 0.5} cornerRadius={3} />
          </View>
          <View style={{ gap: w * 0.015 }}>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: Tinctures.blush, letterSpacing: 1 }}>{`IT'S ${region.name.toUpperCase()}`}</Text>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.045, color: '#FFFFFF' }}>
              {levelTitle} · depth {depth}{rank ? ` · #${formatCount(rank)} of ${formatCount(total)}` : ''}
            </Text>
          </View>
          <CardBrand width={w} color="#FFFFFF" ring="#FFFFFF" />
        </CardBase>
      ),
    },
    {
      name: 'Catalogue',
      render: (w) => (
        <CardBase width={w} background={Tinctures.sable} style={{ justifyContent: 'space-between' }}>
          <View style={[cardStyles.row, { justifyContent: 'space-between' }]}>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#A0A3AA', letterSpacing: 1 }}>NICHE STANDARD · CATALOGUE</Text>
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
              ['DEPTH', `${depth} / 100 · ${levelTitle.toUpperCase()}`],
              ['RATIO', ratio],
              ['RANK', rank ? `#${formatCount(rank)} OF ${formatCount(total)}` : '–'],
            ].map(([label, value]) => (
              <View key={label} style={[cardStyles.row, { borderBottomWidth: 1, borderColor: '#2E3035', paddingBottom: w * 0.012 }]}>
                <Text style={{ flex: 1, fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#A0A3AA', letterSpacing: 1 }}>{label}</Text>
                <Text style={{ fontFamily: Fonts.monoBold, fontSize: w * 0.032, color: '#FFFFFF' }}>{value}</Text>
              </View>
            ))}
            <View style={[cardStyles.row, { gap: w * 0.02 }]}>
              <Text style={{ flex: 1, fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#A0A3AA', letterSpacing: 1 }}>TINCTURES</Text>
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
      name: 'Rarity',
      render: (w) => (
        <CardBase width={w} background={Tinctures.blush} style={{ justifyContent: 'space-between' }}>
          <View style={{ gap: w * 0.02 }}>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: Tinctures.gules, letterSpacing: 1 }}>HOW NICHE IS IT?</Text>
            <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.15, color: Tinctures.sable, letterSpacing: -2, lineHeight: w * 0.15 }}>
              {percentile != null ? `${percentile}%` : `${depth}`}
            </Text>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.045, color: Tinctures.sable }}>
              {percentile != null ? 'of all flags are better known than this one.' : 'out of 100 on the depth scale.'}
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

  return <ShareCardPicker cards={cards} title={`${region.name} on Niche Standard`} />;
}
