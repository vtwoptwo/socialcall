import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export function Megaphone({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
    </Svg>
  );
}

export function Rings() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[460, 320, 200].map((d, i) => (
        <View key={d} style={{ position: 'absolute', alignSelf: 'center', top: 200 - d / 2 + 40, width: d, height: d, borderRadius: d / 2, backgroundColor: `rgba(255,255,255,${0.05 + i * 0.03})` }} />
      ))}
    </View>
  );
}
