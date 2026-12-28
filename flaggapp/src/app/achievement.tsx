import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { setAchievementScreenShowing } from '@/components/AchievementUnlocked';
import { Icon } from '@/components/Icon';
import { t } from '@/i18n';
import { achievementProgress, ACHIEVEMENTS, nextInGroup, type Achievement } from '@/lib/achievements';
import { haptics } from '@/lib/haptics';
import { dismissAnnouncement, useAnnouncements } from '@/services/activity';
import { useAchievementStats } from '@/state/achievementStats';
import { useAppStore } from '@/state/store';
import { Fonts, Tinctures } from '@/theme';

/** Every unlock is in Or, whatever its group. */
const OR = '#FFD21E';
const CONFETTI_COLOURS = ['#FFD21E', '#D6D2CC', '#FFFFFF', '#A39E98', '#FFD21E', '#615D59', '#F2BF00'];
const BURST = 70;
const RAIN = 28;
const BURST_SECONDS = 3.2;
/** Points along each piece's flight that the animation passes through. */
const BURST_STEPS = [0, 0.1, 0.2, 0.35, 0.5, 0.7, 1];

/**
 * A newly earned achievement, full screen, with confetti. It's its own screen (opened by
 * AchievementAnnouncer) rather than a React Native Modal, so it stacks properly on top of
 * whatever is showing, sheets and tabs included, and can never be left blocking the app.
 */
export default function AchievementScreen() {
  const pending = useAnnouncements((s) => s.pending);
  // Keep showing the last one while the screen closes.
  const [shown, setShown] = useState<Achievement | undefined>(pending[0]);
  const current = pending[0] ?? shown;
  if (pending[0] && pending[0] !== shown) setShown(pending[0]);

  useEffect(() => {
    setAchievementScreenShowing(true);
    return () => setAchievementScreenShowing(false);
  }, []);
  useEffect(() => {
    if (!current && router.canGoBack()) router.back();
  }, [current]);

  if (!current) return <View style={styles.backdrop} />;
  const next = () => {
    if (useAnnouncements.getState().pending.length <= 1) router.back();
    dismissAnnouncement();
  };
  return <Celebration key={current.id} achievement={current} onContinue={next} />;
}

function Celebration({ achievement, onContinue }: { achievement: Achievement; onContinue: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const stats = useAchievementStats();
  const unlocks = useAppStore((s) => s.achievements);
  const earnedIDs = useMemo(() => new Set([...Object.keys(unlocks), achievement.id]), [unlocks, achievement.id]);
  const next = nextInGroup(achievement.id, earnedIDs);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [burst, setBurst] = useState(0);
  const [pop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    haptics.success();
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
  }, [pop]);

  const badgeSize = Math.min(176, width * 0.42);
  const badgeCentre = { x: width / 2, y: insets.top + 64 + badgeSize / 2 };
  const share = () => router.push({ pathname: '/share-badge', params: { id: achievement.id } });
  const again = () => {
    haptics.tap();
    setBurst((b) => b + 1);
  };

  return (
    <View style={[styles.backdrop, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      {!reduceMotion && <ConfettiRain width={width} height={height} />}
      {!reduceMotion && <ConfettiBurst key={burst} origin={badgeCentre} />}

      <View style={styles.content} accessibilityViewIsModal>
        <Text style={[styles.kicker, { color: OR }]} accessibilityRole="header">{t('Achievement unlocked')}</Text>

        <Pressable onPress={again} accessibilityRole="button" accessibilityLabel={t('{title} badge. Tap for more confetti.', { title: achievement.title })}>
          <Animated.View
            style={{
              transform: [
                { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
                { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '0deg'] }) },
              ],
            }}>
            <View style={[styles.ring, { width: badgeSize + 24, height: badgeSize + 24, borderRadius: (badgeSize + 24) / 2, borderColor: `${OR}55` }]}>
              <View style={[styles.badge, { width: badgeSize, height: badgeSize, borderRadius: badgeSize / 2, backgroundColor: OR }]}>
                <Icon name={achievement.icon} size={badgeSize * 0.42} color={Tinctures.sable} />
              </View>
            </View>
          </Animated.View>
        </Pressable>

        <View style={{ alignItems: 'center', gap: 8 }}>
          <Text style={styles.title}>{achievement.title}</Text>
          <Text style={styles.detail}>{achievement.detail}</Text>
        </View>

        <View style={{ alignSelf: 'stretch', gap: 8 }}>
          <Text style={styles.count}>{t('{earned} of {count} earned', { earned: earnedIDs.size, count: ACHIEVEMENTS.length })}</Text>
          <View style={styles.segments} accessibilityElementsHidden>
            {ACHIEVEMENTS.map((a) => (
              <View
                key={a.id}
                style={[styles.segment, {
                  backgroundColor: a.id === achievement.id ? OR : earnedIDs.has(a.id) ? '#FFFFFF' : '#FFFFFF26',
                }]}
              />
            ))}
          </View>
        </View>

        {next && (
          <View style={styles.next}>
            <View style={[styles.nextIcon, { borderColor: OR }]}>
              <Icon name={next.icon} size={20} color={OR} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.nextKicker}>{t('Next up')}</Text>
              <Text style={styles.nextTitle}>{next.title}</Text>
              <Text style={styles.nextDetail}>{next.detail}</Text>
              <View style={styles.nextTrack}>
                <View style={{ width: `${Math.round(achievementProgress(next, stats) * 100)}%`, height: '100%', backgroundColor: OR }} />
              </View>
            </View>
          </View>
        )}
      </View>

      <View style={styles.buttons}>
        <Pressable onPress={share} style={({ pressed }) => [styles.button, styles.shareButton, pressed && { opacity: 0.7 }]} accessibilityRole="button">
          <Icon name="share" size={17} color="#FFFFFF" />
          <Text style={[styles.buttonText, { color: '#FFFFFF' }]}>{t('Share this badge')}</Text>
        </Pressable>
        <Pressable
          onPress={onContinue}
          style={({ pressed }) => [styles.button, { backgroundColor: OR }, pressed && { opacity: 0.8 }]}
          accessibilityRole="button">
          <Text style={[styles.buttonText, { color: Tinctures.sable }]}>{t('Continue')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Pseudo-random numbers that stay the same across re-renders. */
function pieces<T>(count: number, make: (random: () => number, index: number) => T): T[] {
  let seed = 0x9e3779b9;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  return Array.from({ length: count }, (_, i) => make(random, i));
}

interface Piece { colour: string; w: number; h: number; round: boolean }

const piece = (random: () => number, i: number): Piece => {
  const round = random() < 0.25;
  const w = round ? 8 : 6 + random() * 6;
  return { colour: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length], w, h: round ? w : w * (1.4 + random()), round };
};

/** Confetti thrown out of the badge, then falling under gravity and fading out. */
function ConfettiBurst({ origin }: { origin: { x: number; y: number } }) {
  const [t] = useState(() => new Animated.Value(0));
  const flight = useMemo(() => pieces(BURST, (random, i) => {
    const angle = -Math.PI / 2 + (random() - 0.5) * Math.PI * 1.5;
    const speed = 420 + random() * 680;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const drag = 1.6;
    const gravity = 1200;
    // Air drag slows the throw; gravity pulls everything down to a gentle terminal speed.
    const at = (s: number) => {
      const time = s * BURST_SECONDS;
      const slow = (1 - Math.exp(-drag * time)) / drag;
      return {
        x: vx * slow + Math.sin(time * (3 + random())) * 6,
        y: vy * slow + (gravity / drag) * (time - slow),
      };
    };
    const path = BURST_STEPS.map(at);
    return {
      ...piece(random, i),
      xs: path.map((p) => p.x),
      ys: path.map((p) => p.y),
      spin: (random() < 0.5 ? -1 : 1) * (360 + random() * 900),
      flip: 2 + Math.floor(random() * 4),
    };
  }), []);

  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: BURST_SECONDS * 1000, easing: Easing.linear, useNativeDriver: true }).start();
  }, [t]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flight.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: origin.x - p.w / 2,
            top: origin.y - p.h / 2,
            width: p.w,
            height: p.h,
            borderRadius: p.round ? p.w / 2 : 1.5,
            backgroundColor: p.colour,
            opacity: t.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: t.interpolate({ inputRange: BURST_STEPS, outputRange: p.xs }) },
              { translateY: t.interpolate({ inputRange: BURST_STEPS, outputRange: p.ys }) },
              { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              { scaleY: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, -1, 1, -1, 1].map((v) => (p.flip % 2 ? v : 1)) }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

/** A light, endless fall of confetti from the top of the screen while the badge is up. */
function ConfettiRain({ width, height }: { width: number; height: number }) {
  const drops = useMemo(() => pieces(RAIN, (random, i) => ({
    ...piece(random, i + 3),
    x: random() * width,
    sway: 10 + random() * 24,
    duration: 3800 + random() * 3200,
    delay: random() * 3500,
    spin: (random() < 0.5 ? -1 : 1) * (180 + random() * 540),
    value: new Animated.Value(0),
  })), [width]);

  useEffect(() => {
    const loops = drops.map((drop) => Animated.loop(
      Animated.sequence([
        Animated.delay(drop.delay),
        Animated.timing(drop.value, { toValue: 1, duration: drop.duration, easing: Easing.linear, useNativeDriver: true }),
      ]),
    ));
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [drops]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {drops.map((drop, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: drop.x,
            top: -20,
            width: drop.w,
            height: drop.h,
            borderRadius: drop.round ? drop.w / 2 : 1.5,
            backgroundColor: drop.colour,
            opacity: 0.85,
            transform: [
              { translateY: drop.value.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
              { translateX: drop.value.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, drop.sway, 0, -drop.sway, 0] }) },
              { rotate: drop.value.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${drop.spin}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#141312', paddingHorizontal: 24, justifyContent: 'space-between' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22, maxWidth: 440, alignSelf: 'center', width: '100%' },
  kicker: { fontFamily: Fonts.bold, fontSize: 15 },
  ring: { borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  badge: { alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD21E', shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  title: { fontFamily: Fonts.display, fontSize: 36, letterSpacing: -1, color: '#FFFFFF', textAlign: 'center' },
  detail: { fontFamily: Fonts.body, fontSize: 16, color: '#FFFFFFB3', textAlign: 'center' },
  count: { fontFamily: Fonts.semibold, fontSize: 13, color: '#FFFFFFB3' },
  segments: { flexDirection: 'row', gap: 3, height: 5 },
  segment: { flex: 1, borderRadius: 2 },
  next: { alignSelf: 'stretch', flexDirection: 'row', gap: 12, padding: 16, borderRadius: 18, backgroundColor: '#262422' },
  nextIcon: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  nextKicker: { fontFamily: Fonts.semibold, fontSize: 12, color: '#FFFFFF80' },
  nextTitle: { fontFamily: Fonts.bold, fontSize: 18, color: '#FFFFFF' },
  nextDetail: { fontFamily: Fonts.body, fontSize: 13, color: '#FFFFFFB3' },
  nextTrack: { height: 4, borderRadius: 2, backgroundColor: '#FFFFFF26', overflow: 'hidden', marginTop: 6 },
  buttons: { gap: 10, maxWidth: 440, alignSelf: 'center', width: '100%' },
  button: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: 16 },
  shareButton: { borderWidth: 1, borderColor: '#615D59', backgroundColor: '#1F1E1C' },
  buttonText: { fontFamily: Fonts.semibold, fontSize: 17 },
});
