import { useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { C } from '@/lib/theme';

const PETAL = 'M5.4 0C9 -3.6 14.5 -3.9 19 0C14.5 3.9 9 3.6 5.4 0Z';

type Props = {
  size?: number;
  /** filled: a solid disc with white petals (products here); line: an outlined wheel (something missing). */
  variant?: 'filled' | 'line';
  color?: string;
  /** Fill behind a line wheel, so it reads on a map or photo. */
  bg?: string;
};

// The SocialCall wheel, from the Villa Romana del Casale floor mosaic.
export function Wheel({ size = 24, variant = 'filled', color = C.green, bg = 'transparent' }: Props) {
  const petals = Array.from({ length: 6 }, (_, i) => (
    <Path key={i} d={PETAL} transform={`translate(24 24) rotate(${-90 + 60 * i})`} fill={variant === 'filled' ? '#fff' : color} />
  ));
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {variant === 'filled' ? (
        <G>
          <Circle cx={24} cy={24} r={23} fill={color} stroke="#fff" strokeWidth={2} />
          {petals}
          <Circle cx={24} cy={24} r={4.3} fill="#fff" />
          <Circle cx={24} cy={24} r={2} fill={color} />
        </G>
      ) : (
        <G>
          <Circle cx={24} cy={24} r={21.2} fill={bg} stroke={color} strokeWidth={3} />
          {petals}
          <Circle cx={24} cy={24} r={4.3} fill={color} />
          <Circle cx={24} cy={24} r={2} fill={bg === 'transparent' ? '#fff' : bg} />
        </G>
      )}
    </Svg>
  );
}

export function StatusWheel({ status, size = 20, bg }: { status: 'here' | 'missing' | 'unknown'; size?: number; bg?: string }) {
  if (status === 'missing') return <Wheel size={size} variant="line" color={C.orange} bg={bg ?? '#fff'} />;
  if (status === 'here') return <Wheel size={size} />;
  return <Wheel size={size} variant="line" color={C.sub} bg={bg ?? '#fff'} />;
}

/**
 * A wheel that now and then gives one unhurried turn, as if someone nudged it,
 * and turns when tapped. Stays still if the phone asks for reduced motion.
 */
export function SpinningWheel({ every = [7000, 14000], ...props }: Props & { every?: [number, number] }) {
  const turn = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);
  const still = useRef(false);
  const go = useCallback(() => {
    if (busy.current || still.current) return;
    busy.current = true;
    turn.setValue(0);
    Animated.timing(turn, { toValue: 1, duration: 1400, easing: Easing.bezier(0.55, 0, 0.25, 1), useNativeDriver: true }).start(() => {
      busy.current = false;
    });
  }, [turn]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (still.current = r)).catch(() => {});
    const next = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        go();
        next();
      }, every[0] + Math.random() * (every[1] - every[0]));
    };
    timer = setTimeout(() => {
      go();
      next();
    }, 900);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [go, every]);
  return (
    <Pressable onPress={go} accessibilityRole="image" accessibilityLabel="SocialCall wheel">
      <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Wheel {...props} />
      </Animated.View>
    </Pressable>
  );
}
