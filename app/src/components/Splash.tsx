import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { C } from '@/lib/theme';
import { Wheel } from './Wheel';

// The opening animation, made only of tiles (no image):
// 1. loose tesserae fly in and set themselves in rings, the way Roman mosaics
//    were laid (opus vermiculatum), forming the wheel in stone and terracotta;
// 2. a wave runs out from the hub and turns each tile over into the colours of
//    the SocialCall icon, which is used as the stencil;
// 3. the grout closes, the tiles become the icon, it spins once, the app opens.

const ICON = 200;
const UNIT = ICON / 48; // the icon is drawn in a 48-unit box
const STEP = 1.95; // tile pitch, in icon units

const GROUND = ['#ECE0C8', '#E4D5B9', '#F1E7D3', '#DCCBAB', '#E8DABF'];
const PETAL = ['#B5573A', '#A84B31', '#C3693F', '#9C452F', '#B9603C'];
const HUB = ['#5B3A29', '#6B4530', '#4E3224'];
const BAND = ['#7A5A3C', '#6C4F34', '#87663F', '#5F4630'];
const DOT = ['#C9973F', '#D3A44B'];
const GREEN = C.green;

// Fixed pseudo-random numbers, so every launch is the same.
const rnd = (a: number, b: number, k = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
  return x - Math.floor(x);
};
const pick = (list: string[], a: number, b: number) => list[Math.floor(rnd(a, b, 9) * list.length)];

// Which part of the wheel a point (in icon units, centred) falls in.
function region(x: number, y: number): 'dot' | 'hub' | 'petal' | 'ground' | 'band' {
  const r = Math.hypot(x, y);
  if (r <= 2) return 'dot';
  if (r <= 4.3) return 'hub';
  if (r >= 20.6) return 'band';
  for (let i = 0; i < 6; i++) {
    const a = ((-90 + 60 * i) * Math.PI) / 180;
    const u = x * Math.cos(a) + y * Math.sin(a);
    const v = -x * Math.sin(a) + y * Math.cos(a);
    if (((u - 12.2) / 6.8) ** 2 + (v / 2.9) ** 2 <= 1) return 'petal';
  }
  return 'ground';
}

export type Tile = { key: string; x: number; y: number; size: number; angle: number; from: string; to: string; ring: number; ringT: number; a: number; b: number };

export function layTiles(): Tile[] {
  const tiles: Tile[] = [];
  const rings = Math.floor(22.6 / STEP);
  for (let k = 0; k <= rings; k++) {
    const r = k === 0 ? 0 : k * STEP;
    const n = k === 0 ? 1 : Math.max(6, Math.round((2 * Math.PI * r) / STEP));
    const offset = rnd(k, 0, 5) * Math.PI;
    for (let m = 0; m < n; m++) {
      const th = offset + (2 * Math.PI * m) / n;
      const x = r * Math.cos(th);
      const y = r * Math.sin(th);
      const part = region(x, y);
      const from =
        part === 'dot' ? pick(DOT, k, m) : part === 'hub' ? pick(HUB, k, m) : part === 'petal' ? pick(PETAL, k, m) : part === 'band' ? pick(BAND, k, m) : pick(GROUND, k, m);
      const to = part === 'hub' || part === 'petal' ? '#FFFFFF' : GREEN;
      tiles.push({
        key: `${k}-${m}`,
        x,
        y,
        size: STEP * (0.84 + rnd(k, m, 1) * 0.1),
        angle: (th * 180) / Math.PI + (rnd(k, m, 2) - 0.5) * 14,
        from,
        to,
        ring: k / rings,
        ringT: m / n,
        a: k,
        b: m,
      });
    }
  }
  return tiles;
}

export function Splash({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const gather = useRef(new Animated.Value(0)).current;
  const turn = useRef(new Animated.Value(0)).current;
  const settle = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const run = (v: Animated.Value, duration: number, easing = Easing.linear) => Animated.timing(v, { toValue: 1, duration, easing, useNativeDriver: true });
    const anim = Animated.sequence([
      run(gather, 1900),
      Animated.delay(450),
      run(turn, 1200),
      Animated.delay(150),
      run(settle, 500, Easing.bezier(0.4, 0, 0.2, 1)),
      run(spin, 1000, Easing.bezier(0.6, 0, 0.3, 1)),
      Animated.delay(150),
      Animated.timing(out, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]);
    anim.start(({ finished }) => finished && onDone());
    return () => anim.stop();
  }, [gather, turn, settle, spin, out, onDone]);

  const tiles = useMemo(() => {
    const reach = Math.max(width, height) * 0.7;
    return layTiles().map((t) => {
      const px = t.x * UNIT;
      const py = t.y * UNIT;
      const s = t.size * UNIT;
      // Each tile starts somewhere loose around the screen and arrives in order:
      // hub first, then ring by ring, each ring laid round like a mosaicist would.
      const start = Math.min(0.72, t.ring * 0.62 + t.ringT * 0.08 + rnd(t.a, t.b, 3) * 0.04);
      // Piecewise curve: fast start, a slight overshoot, then rest (native driver safe).
      const fly = gather.interpolate({ inputRange: [start, start + 0.09, start + 0.19, start + 0.28], outputRange: [0, 0.66, 1.035, 1], extrapolate: 'clamp' });
      const dir = rnd(t.a, t.b, 4) * Math.PI * 2;
      const dist = reach * (0.55 + rnd(t.a, t.b, 6) * 0.45);
      const flipAt = Math.min(0.78, t.ring * 0.66 + rnd(t.a, t.b, 7) * 0.08);
      const flip = turn.interpolate({ inputRange: [flipAt, flipAt + 0.22], outputRange: [0, 1], extrapolate: 'clamp' });
      return (
        <Animated.View
          key={t.key}
          style={{
            position: 'absolute',
            left: ICON / 2 + px - s / 2,
            top: ICON / 2 + py - s / 2,
            width: s,
            height: s,
            opacity: fly.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [Math.cos(dir) * dist, 0] }) },
              { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [Math.sin(dir) * dist, 0] }) },
              { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: [`${t.angle + (rnd(t.a, t.b, 8) - 0.5) * 540}deg`, `${t.angle}deg`] }) },
              { scale: fly.interpolate({ inputRange: [0, 1], outputRange: [1.8, 1] }) },
              // Turning over: squeeze flat, change colour, open again.
              { scaleX: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.05, 1] }) },
              // The grout closes as the tiles become the icon.
              { scale: settle.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] }) },
            ],
          }}
        >
          <View style={[st.face, { backgroundColor: t.from, borderRadius: s * 0.14 }]} />
          <Animated.View
            style={[st.face, { backgroundColor: t.to, borderRadius: s * 0.14, opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] }) }]}
          />
        </Animated.View>
      );
    });
  }, [width, height, gather, turn, settle]);

  return (
    <Animated.View style={[st.root, { opacity: out }]} accessibilityLabel="SocialCall is opening">
      <View style={{ width: ICON, height: ICON, marginTop: (height - ICON) / 2 - 20 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: settle.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }) }]}>{tiles}</Animated.View>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { opacity: settle, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] },
          ]}
        >
          <Wheel size={ICON} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg, alignItems: 'center', overflow: 'hidden' },
  face: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});
