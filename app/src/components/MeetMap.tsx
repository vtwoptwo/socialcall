import { StyleSheet, View } from 'react-native';
import type { Spot } from '@/lib/calls';
import { C } from '@/lib/theme';
import { Initials } from './ui';

// Web has no native map: place you and them on a plain card by their
// relative position, with a dashed line between.
export function MeetMap({ me, them, name, height = 220 }: { me: Spot; them: Spot; name: string; height?: number }) {
  const dx = (them.lng - me.lng) * 0.62;
  const dy = them.lat - me.lat;
  const k = 0.38 / Math.max(Math.abs(dx), Math.abs(dy), 1e-6);
  const a = { x: 50 - dx * k * 100, y: 50 + dy * k * 100 };
  const b = { x: 50 + dx * k * 100, y: 50 - dy * k * 100 };
  const steps = Array.from({ length: 14 }, (_, i) => (i + 0.5) / 14);
  return (
    <View style={[st.map, { height }]}>
      {steps.map((t) => (
        <View key={t} style={[st.dash, { left: `${a.x + (b.x - a.x) * t}%`, top: `${a.y + (b.y - a.y) * t}%` }]} />
      ))}
      <View style={[st.me, { left: `${a.x}%`, top: `${a.y}%` }]} />
      <View style={[st.them, { left: `${b.x}%`, top: `${b.y}%` }]}>
        <Initials name={name} size={40} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  map: { borderRadius: 24, overflow: 'hidden', backgroundColor: C.map },
  dash: { position: 'absolute', width: 5, height: 5, marginLeft: -2.5, marginTop: -2.5, borderRadius: 3, backgroundColor: C.green },
  me: { position: 'absolute', width: 18, height: 18, marginLeft: -9, marginTop: -9, borderRadius: 9, backgroundColor: '#3B82F6', borderWidth: 3, borderColor: '#fff' },
  them: { position: 'absolute', marginLeft: -23, marginTop: -23, padding: 3, borderRadius: 26, backgroundColor: C.green },
});
