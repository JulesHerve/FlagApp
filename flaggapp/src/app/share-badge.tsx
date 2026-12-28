import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/Icon';
import { Pennant } from '@/components/Pennant';
import { CardBase, CardBrand, ShareCardPicker, type ShareCard } from '@/components/ShareCards';
import { EmptyState } from '@/components/ui';
import { locale, t } from '@/i18n';
import { ACHIEVEMENT_GROUPS, ACHIEVEMENTS, groupOf } from '@/lib/achievements';
import { useNow } from '@/state/hooks';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures } from '@/theme';

const byID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

/** An earned achievement as a choice of shareable images. */
export default function ShareBadgeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const unlocks = useAppStore((s) => s.achievements);
  const now = useNow();
  const achievement = byID.get(id);
  if (!achievement) return <EmptyState icon="info" title={t('Badge not found')} message={t('This achievement couldn\'t be loaded.')} />;

  const group = groupOf(achievement.id);
  const earned = Object.keys(unlocks).length;
  const date = new Date(unlocks[achievement.id] ?? now.getTime())
    .toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
  const groupAchievements = group.ids.map((other) => byID.get(other)!).filter(Boolean);

  const cards: ShareCard[] = [
    {
      name: t('Pennant'),
      render: (w) => (
        <CardBase width={w} background={group.color} style={{ justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: Fonts.monoBold, fontSize: w * 0.03, color: Tinctures.sable }}>{t('Achievement unlocked')}</Text>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: Tinctures.sable }}>{date}</Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            {/* The rope it hangs from. */}
            <View style={{ alignSelf: 'stretch', height: 3, backgroundColor: Tinctures.sable, marginHorizontal: -w * 0.07, marginBottom: -2 }} />
            <View style={{ transform: [{ rotate: '-3deg' }] }}>
              <Pennant icon={achievement.icon} color="#FFFFFF" tint="#FFFFFF" earned progress={1} width={w * 0.36} />
            </View>
          </View>
          <View style={{ gap: w * 0.015 }}>
            <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.11, lineHeight: w * 0.115, color: Tinctures.sable, letterSpacing: -1.5 }}>
              {achievement.title}
            </Text>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.045, color: Tinctures.sable }}>{achievement.detail}</Text>
            <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: Tinctures.sable, marginTop: w * 0.01 }}>
              {t('{earned} of {count} flying · {title}', { earned, count: ACHIEVEMENTS.length, title: group.title })}
            </Text>
          </View>
          <CardBrand width={w} color={Tinctures.sable} onLight={group.color === Tinctures.or} />
        </CardBase>
      ),
    },
    {
      name: t('Bunting'),
      render: (w) => (
        <CardBase width={w} background={Tinctures.sable} style={{ justifyContent: 'space-between' }}>
          <View style={{ marginHorizontal: -w * 0.07 }}>
            <View style={{ height: 3, backgroundColor: '#FFFFFF', marginTop: w * 0.02 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: -1 }}>
              {groupAchievements.map((a, i) => (
                <View key={a.id} style={{ transform: [{ rotate: `${(i % 2 ? 3 : -3)}deg` }], opacity: unlocks[a.id] != null || a.id === achievement.id ? 1 : 0.35 }}>
                  <Pennant icon={a.icon} color={a.id === achievement.id ? group.color : unlocks[a.id] != null ? group.tint : '#FFFFFF'}
                    tint={group.tint} earned progress={1} width={w * 0.12} />
                </View>
              ))}
            </View>
          </View>
          <View style={{ gap: w * 0.02 }}>
            <Text style={{ fontFamily: Fonts.monoBold, fontSize: w * 0.03, color: Tinctures.or }}>{t('New pennant')}</Text>
            <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.12, lineHeight: w * 0.125, color: '#FFFFFF', letterSpacing: -1.5 }}>
              {achievement.title}
            </Text>
            <Text style={{ fontFamily: Fonts.body, fontSize: w * 0.045, color: '#FFFFFFB3' }}>{achievement.detail}</Text>
          </View>
          <View style={{ gap: w * 0.03 }}>
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {ACHIEVEMENTS.map((a) => (
                <View key={a.id} style={{
                  flex: 1, height: w * 0.018, borderRadius: 2,
                  backgroundColor: a.id === achievement.id ? group.color : unlocks[a.id] != null ? '#FFFFFF' : '#FFFFFF26',
                }} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <CardBrand width={w} color="#FFFFFF" />
              <Text style={{ fontFamily: Fonts.mono, fontSize: w * 0.03, color: '#FFFFFF99' }}>{`${earned}/${ACHIEVEMENTS.length}`}</Text>
            </View>
          </View>
        </CardBase>
      ),
    },
    {
      name: t('Medal'),
      render: (w) => (
        <CardBase width={w} background={Tinctures.argent} style={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: Fonts.monoBold, fontSize: w * 0.03, letterSpacing: 2, color: Tinctures.sable, alignSelf: 'flex-start' }}>
            {date}
          </Text>
          <View style={{ width: w * 0.56, height: w * 0.56, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={w * 0.56} height={w * 0.56} style={{ position: 'absolute' }}>
              <Circle cx={w * 0.28} cy={w * 0.28} r={w * 0.27} fill="none" stroke={Tinctures.sable} strokeWidth={2} strokeDasharray="6 6" />
              <Circle cx={w * 0.28} cy={w * 0.28} r={w * 0.22} fill={group.color} stroke={Tinctures.sable} strokeWidth={4} />
            </Svg>
            <Icon name={achievement.icon} size={w * 0.18} color={Tinctures.sable} />
          </View>
          <View style={{ alignItems: 'center', gap: w * 0.015 }}>
            <Text style={{ fontFamily: Fonts.display, fontSize: w * 0.1, color: Tinctures.sable, textAlign: 'center', letterSpacing: -1 }}>{achievement.title}</Text>
            <Text style={{ fontFamily: Fonts.semibold, fontSize: w * 0.042, color: '#4A4D55', textAlign: 'center' }}>{achievement.detail}</Text>
            <View style={{ flexDirection: 'row', gap: w * 0.015, marginTop: w * 0.02 }}>
              {ACHIEVEMENT_GROUPS.map((g) => (
                <View key={g.id} style={{ width: w * 0.035, height: w * 0.035, borderRadius: 3, backgroundColor: g.color, borderWidth: 1.5, borderColor: Tinctures.sable, opacity: g.id === group.id ? 1 : 0.35 }} />
              ))}
            </View>
          </View>
          <CardBrand width={w} color={Tinctures.sable} />
        </CardBase>
      ),
    },
  ];

  return <ShareCardPicker cards={cards} title={t('{title} on Flag Hunter', { title: achievement.title })} />;
}
