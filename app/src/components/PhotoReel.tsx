import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type ViewStyle } from 'react-native';

// Cambridge, out and about: a slow cross-fading reel of everyday university life,
// mostly sport, in the spirit of the mosaic of women running and playing ball.
export const REEL = [
  { src: require('../../assets/photos/gowns_bridge.jpg'), pos: { left: '50%', top: '40%' }, label: 'Four students in gowns by the Bridge of Sighs, St John’s College' },
  { src: require('../../assets/photos/hockey.jpg'), pos: { left: '60%', top: '30%' }, label: 'A hockey player running with the ball' },
  { src: require('../../assets/photos/kickboxing.jpg'), pos: { left: '55%', top: '50%' }, label: 'Two women kickboxing at the University of Cambridge Sports Centre' },
  { src: require('../../assets/photos/rowing.jpg'), pos: { left: '45%', top: '60%' }, label: 'A rowing eight on the Cam, watched by a crowd on the bank' },
  { src: require('../../assets/photos/ice_hockey.jpg'), pos: { left: '50%', top: '45%' }, label: 'The Cambridge ice hockey team celebrating along the bench' },
  { src: require('../../assets/photos/ascot.jpg'), pos: { left: '66%', top: '50%' }, label: 'A woman leading the winning horse at the races' },
] as const;

const HOLD = 4200;
const FADE = 1400;

export function PhotoReel({ style }: { style?: ViewStyle }) {
  const [i, setI] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const zoom = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    zoom.setValue(0);
    fade.setValue(0);
    const a = Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: FADE, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(zoom, { toValue: 1, duration: HOLD + FADE * 2, easing: Easing.linear, useNativeDriver: true }),
    ]);
    a.start();
    const t = setTimeout(() => setI((x) => (x + 1) % REEL.length), HOLD + FADE);
    return () => {
      a.stop();
      clearTimeout(t);
    };
  }, [i, fade, zoom]);

  const prev = REEL[(i + REEL.length - 1) % REEL.length];
  const cur = REEL[i];
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      <Image source={prev.src} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={prev.pos} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ scale: zoom.interpolate({ inputRange: [0, 1], outputRange: [1.0, 1.08] }) }] }]}>
        <Image source={cur.src} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={cur.pos} accessibilityLabel={cur.label} />
      </Animated.View>
    </View>
  );
}

// Photos for places, by name. A place's own photo from the database wins.
export const PLACE_PHOTO: Record<string, number> = {
  'University Sports Centre': require('../../assets/photos/kickboxing.jpg'),
  'Wilberforce Road Sports Ground': require('../../assets/photos/hockey.jpg'),
  'Goldie Boathouse': require('../../assets/photos/rowing.jpg'),
  'Cambridge Ice Arena': require('../../assets/photos/ice_hockey.jpg'),
};
