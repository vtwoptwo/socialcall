import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import type { Stats } from '@/lib/me';
import { C } from '@/lib/theme';
import { layTiles } from './Splash';
import { T } from './ui';

// Levels are named after how a mosaic is made: each thing you do lays tiles,
// and the wheel on the card fills in as you go.
export const LEVELS = [
  { at: 0, name: 'Tessera', line: 'One tile laid.' },
  { at: 40, name: 'Mortar', line: 'Holding things together.' },
  { at: 100, name: 'Border', line: 'Framing the floor.' },
  { at: 200, name: 'Panel', line: 'A pattern is showing.' },
  { at: 350, name: 'Floor', line: 'People walk on your work.' },
  { at: 550, name: 'Villa', line: 'A whole house of it.' },
];
export const POINTS: Record<keyof Stats, number> = { reviews: 10, posts: 5, helped: 25, calls: 3 };

export function levelOf(s: Stats) {
  const xp = s.reviews * POINTS.reviews + s.posts * POINTS.posts + s.helped * POINTS.helped + s.calls * POINTS.calls;
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].at) i++;
  const next = LEVELS[i + 1];
  const into = next ? (xp - LEVELS[i].at) / (next.at - LEVELS[i].at) : 1;
  return { xp, index: i, level: LEVELS[i], next, into };
}

const TILES = layTiles();
const ART = 132;

// The trading-card status card. It lives on this phone only: nobody else can
// see it, there is no leaderboard, and none of it is sent with a post.
export function StatusCard({ name, stats }: { name: string; stats: Stats }) {
  const { xp, index, level, next, into } = levelOf(stats);
  const shine = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.timing(shine, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.quad), useNativeDriver: true })).start();
  }, [shine]);
  useEffect(() => {
    Animated.timing(bar, { toValue: into, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [into, bar]);

  // Tiles are revealed ring by ring, from the hub out, as you level up.
  const lit = Math.max(19, Math.round(TILES.length * Math.min(1, (index + into) / (LEVELS.length - 1))));
  const art = useMemo(() => {
    const ordered = [...TILES].sort((a, b) => a.ring - b.ring || a.ringT - b.ringT);
    const u = ART / 48;
    return ordered.map((t, i) => (
      <Rect
        key={t.key}
        x={24 * u + t.x * u - (t.size * u) / 2}
        y={24 * u + t.y * u - (t.size * u) / 2}
        width={t.size * u}
        height={t.size * u}
        rx={t.size * u * 0.15}
        fill={i < lit ? t.from : 'rgba(255,255,255,0.12)'}
        transform={`rotate(${t.angle} ${24 * u + t.x * u} ${24 * u + t.y * u})`}
      />
    ));
  }, [lit]);

  const tx = shine.interpolate({ inputRange: [0, 1], outputRange: [-320, 320] });
  const width = bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <LinearGradient colors={['#E9C46A', '#C9973F', '#E9D8A6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.frame}>
      <LinearGradient colors={['#3E7A5B', '#24503B']} style={st.card}>
        <Animated.View pointerEvents="none" style={[st.shine, { transform: [{ translateX: tx }, { rotate: '20deg' }] }]}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>

        <View style={st.top}>
          <T size={22} weight="medium" color="#fff" lines={1} style={{ flex: 1 }}>{name || 'You'}</T>
          <T size={13} color="#F3E3B5">LV</T>
          <T size={30} weight="light" color="#fff" style={{ lineHeight: 34 }}>{index + 1}</T>
        </View>

        <View style={st.art}>
          <Svg width={ART} height={ART}><G>{art}</G></Svg>
        </View>

        <View style={st.typeRow}>
          <View style={st.type}><T size={13} color={C.dark}>{level.name}</T></View>
          <T size={14} color="#E3F0E8" style={{ flex: 1, fontStyle: 'italic' }}>{level.line}</T>
        </View>

        <View style={st.barTrack}>
          <Animated.View style={[st.barFill, { width }]} />
        </View>
        <T size={13} color="#E3F0E8" style={{ marginTop: 6 }}>
          {next ? `${xp} tiles · ${next.at - xp} to ${next.name}` : `${xp} tiles · top level`}
        </T>

        <View style={st.stats}>
          {(
            [
              ['Reviews', stats.reviews],
              ['Helped', stats.helped],
              ['Posts', stats.posts],
              ['Calls', stats.calls],
            ] as const
          ).map(([k, v]) => (
            <View key={k} style={st.stat}>
              <T size={24} weight="light" color="#fff">{v}</T>
              <T size={12} color="#CFE3D6">{k}</T>
            </View>
          ))}
        </View>
        <T size={12} color="#A9C9B6" style={{ marginTop: 12 }}>Kept on this phone. Nobody else sees this card, and nothing you post is linked to it.</T>
      </LinearGradient>
    </LinearGradient>
  );
}

const st = StyleSheet.create({
  frame: { borderRadius: 30, padding: 6, shadowColor: '#7A5A3C', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  card: { borderRadius: 25, padding: 18, overflow: 'hidden' },
  shine: { position: 'absolute', top: -80, bottom: -80, width: 120 },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  art: { marginTop: 12, height: 160, borderRadius: 18, borderWidth: 2, borderColor: 'rgba(243,227,181,0.6)', backgroundColor: 'rgba(0,0,0,0.18)', alignItems: 'center', justifyContent: 'center' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  type: { paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: '#F3E3B5', justifyContent: 'center' },
  barTrack: { marginTop: 14, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5, backgroundColor: '#F3E3B5' },
  stats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)' },
  stat: { alignItems: 'center', minWidth: 60 },
});
