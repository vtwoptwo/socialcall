import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { C } from '@/lib/theme';

// Someone nearby, drawn as an anonymous soft dot with a slow pulse. No name,
// no face: just that a person who might help is around.
export function PersonDot({ seed = 0 }: { seed?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const run = Animated.loop(
      Animated.sequence([
        Animated.delay((seed % 7) * 300),
        Animated.timing(v, { toValue: 1, duration: 2400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    run.start();
    return () => run.stop();
  }, [v, seed]);
  return (
    <View style={st.box}>
      <Animated.View style={[st.halo, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.8] }) }] }]} />
      <View style={st.dot} />
    </View>
  );
}

const st = StyleSheet.create({
  box: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 26, height: 26, borderRadius: 13, backgroundColor: '#C3693F' },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#C3693F', borderWidth: 2.5, borderColor: '#fff', shadowColor: C.dark, shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
});
