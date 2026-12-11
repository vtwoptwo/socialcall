import { StyleSheet, View } from 'react-native';
import type { Spot } from '@/lib/calls';
import { C } from '@/lib/theme';
import { T } from './ui';
import { StatusWheel } from './Wheel';

// Web has no native map: the new place goes where you are.
export function PickMap({ height = 260 }: { start: Spot; onMove: (s: Spot) => void; height?: number }) {
  return (
    <View style={[st.box, { height }]}>
      <StatusWheel status="unknown" size={44} />
      <T size={15} color={C.sub} style={{ marginTop: 10 }}>The place is added where you are.</T>
    </View>
  );
}

const st = StyleSheet.create({
  box: { borderRadius: 24, backgroundColor: C.map, alignItems: 'center', justifyContent: 'center' },
});
