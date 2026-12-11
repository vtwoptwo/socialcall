import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, type PressableProps, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { demoMode } from '@/lib/api';
import { C, F } from '@/lib/theme';

export function T({ children, style, size = 16, weight = 'regular', color = C.ink, lines }: {
  children: ReactNode;
  style?: object;
  size?: number;
  weight?: 'light' | 'regular' | 'medium';
  color?: string;
  lines?: number;
}) {
  return (
    <Text numberOfLines={lines} style={[{ fontFamily: F[weight], fontSize: size, lineHeight: Math.round(size * 1.3), color }, style]}>
      {children}
    </Text>
  );
}

// Like Pressable, but it behaves like an iOS control: it dims and shrinks a
// touch while held, and can tap the Taptic Engine when pressed.
type Haptic = 'light' | 'select' | 'medium' | false;
export function buzz(h: Haptic) {
  if (!h || Platform.OS === 'web') return;
  if (h === 'select') Haptics.selectionAsync();
  else Haptics.impactAsync(h === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
}
export function Press({ style, onPress, haptic = false, shrink = 0.97, ...rest }: PressableProps & { haptic?: Haptic; shrink?: number }) {
  return (
    <Pressable
      {...rest}
      onPress={(e) => {
        buzz(haptic);
        onPress?.(e);
      }}
      style={(state) => [
        (typeof style === 'function' ? style(state) : style) as StyleProp<ViewStyle>,
        state.pressed && { opacity: 0.72, transform: [{ scale: shrink }] },
      ]}
    />
  );
}

export function Button({ label, onPress, kind = 'dark', style, disabled, busy }: {
  label: string;
  onPress: () => void;
  kind?: 'dark' | 'light' | 'outline' | 'white' | 'ghost';
  style?: ViewStyle | ViewStyle[];
  disabled?: boolean;
  busy?: boolean;
}) {
  const bg = { dark: C.dark, light: C.greenPale, outline: 'transparent', white: '#fff', ghost: 'rgba(255,255,255,0.14)' }[kind];
  const fg = kind === 'dark' || kind === 'ghost' ? '#fff' : C.ink;
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      haptic="light"
      disabled={disabled || busy}
      style={() => [
        s.button,
        { backgroundColor: bg, opacity: disabled ? 0.45 : 1 },
        kind === 'outline' && { borderWidth: 1, borderColor: C.border },
        kind === 'ghost' && { borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
        ...(Array.isArray(style) ? style : [style]),
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <T size={17} color={fg}>{label}</T>}
    </Press>
  );
}

export function Pill({ label, selected, onPress, tone = 'dark' }: { label: string; selected: boolean; onPress: () => void; tone?: 'dark' | 'orange' | 'onGreen' }) {
  if (tone === 'onGreen') {
    // A quick reply on a green screen: solid white, so it reads at a glance.
    return (
      <Press accessibilityRole="button" onPress={onPress} haptic="light" hitSlop={4} style={[s.pill, { backgroundColor: '#fff', borderColor: '#fff', height: 46, paddingHorizontal: 18 }]}>
        <T size={16} weight="medium" color={C.green}>{label}</T>
      </Press>
    );
  }
  const on = tone === 'orange' ? C.orange : C.dark;
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      haptic="select"
      shrink={0.94}
      hitSlop={4}
      style={[s.pill, selected ? { backgroundColor: on, borderColor: on } : { borderColor: C.border }]}
    >
      <T size={15} color={selected ? '#fff' : C.ink}>{label}</T>
    </Press>
  );
}

export function IconButton({ label, onPress, children, style }: { label: string; onPress: () => void; children: ReactNode; style?: ViewStyle }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} shrink={0.9} style={[s.icon, style]}>
      {children}
    </Press>
  );
}

export function BackButton({ style, close }: { style?: ViewStyle; close?: boolean }) {
  return (
    <IconButton label={close ? 'Close' : 'Back'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={style}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        <Path d={close ? 'M6 6l12 12M18 6L6 18' : 'M19 12H5M11 6l-6 6 6 6'} />
      </Svg>
    </IconButton>
  );
}

// Stock portraits for the demo friends (see assets/avatars/SOURCES.md). Only
// used in demo mode, so a real friend who happens to share a name never gets
// a stranger's face.
const FACES: Record<string, number> = {
  maya: require('../../assets/avatars/maya.jpg'),
  priya: require('../../assets/avatars/priya.jpg'),
  sofia: require('../../assets/avatars/sofia.jpg'),
  amara: require('../../assets/avatars/amara.jpg'),
  lena: require('../../assets/avatars/lena.jpg'),
  jo: require('../../assets/avatars/jo.jpg'),
  noor: require('../../assets/avatars/noor.jpg'),
  elena: require('../../assets/avatars/elena.jpg'),
};

export function Initials({ name, size = 44 }: { name: string; size?: number }) {
  const hue = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const tones = ['#CFE3D6', '#E8DCC4', '#D6E2EC', '#E9D6DC', '#DDE6C8'];
  const face = demoMode.on ? FACES[name.trim().toLowerCase()] : undefined;
  const ring = { width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: C.bg };
  if (face) return <Image source={face} style={[ring, { backgroundColor: tones[hue % tones.length] }]} />;
  return (
    <View style={[ring, { backgroundColor: tones[hue % tones.length], alignItems: 'center', justifyContent: 'center' }]}>
      <T size={size * 0.38} weight="medium">{(name.trim()[0] ?? '?').toUpperCase()}</T>
    </View>
  );
}

export function Notice({ text }: { text: string }) {
  return (
    <View style={s.notice}>
      <T size={14} color={C.orange}>{text}</T>
    </View>
  );
}

export const s = StyleSheet.create({
  button: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  pill: { minWidth: 58, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  icon: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  notice: { borderRadius: 16, backgroundColor: C.orangePale, padding: 12, marginTop: 12 },
});

// An anonymous avatar: a small square of mosaic tiles chosen from a seed, so
// posts look like people wrote them without saying who did.
const TILE_COLOURS = ['#B5573A', '#C3693F', '#2F6B4E', '#3F7358', '#E4D5B9', '#C9973F', '#7A5A3C', '#9CC2AD'];
export function TileAvatar({ seed, size = 44 }: { seed: string | number; size?: number }) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const cells = Array.from({ length: 9 }, (_, i) => TILE_COLOURS[(h >>> (i * 3)) % TILE_COLOURS.length]);
  const gap = Math.max(1.5, size * 0.05);
  const cell = (size - gap * 4) / 3;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: '#EFE6D3', padding: gap, flexDirection: 'row', flexWrap: 'wrap', gap, overflow: 'hidden' }}>
      {cells.map((c, i) => (
        <View key={i} style={{ width: cell, height: cell, borderRadius: cell * 0.2, backgroundColor: c }} />
      ))}
    </View>
  );
}
