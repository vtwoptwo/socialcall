import { Pressable, StyleSheet, View } from 'react-native';
import type { PlaceSummary } from '@/lib/api';
import type { Person } from '@/lib/calls';
import { PersonDot } from './PersonDot';
import { Initials } from './ui';
import { C } from '@/lib/theme';
import { T } from './ui';
import { StatusWheel } from './Wheel';

export type MapProps = {
  places: PlaceSummary[];
  center: { lat: number; lng: number };
  onPick: (p: PlaceSummary) => void;
  people?: Person[];
  // Show the blue dot only once location is already allowed, so the map
  // never triggers its own permission prompt.
  showsUser?: boolean;
  friends?: { name: string; lat: number; lng: number }[];
  onFriend?: (name: string) => void;
  onPerson?: () => void;
  onMapPress?: () => void;
  bottomInset?: number;
};

// Web has no native map: draw the places on a plain grid, positioned by
// their real coordinates around the centre (about 3 km across).
export function PlacesMap({ places, center, onPick, people = [], showsUser = false, friends = [], onFriend, onPerson, onMapPress, bottomInset = 0 }: MapProps) {
  const span = 0.03;
  const pos = (p: { lat: number; lng: number }) => ({
    left: `${50 + ((p.lng - center.lng) / (span * 1.6)) * 100}%` as const,
    top: `${50 - ((p.lat - center.lat) / span) * 100}%` as const,
  });
  return (
    <View style={[st.map, { paddingBottom: bottomInset }]}>
      <Pressable accessibilityLabel="Map" onPress={() => onMapPress?.()} style={{ flex: 1 }}>
      {[20, 40, 60, 80].map((x) => (
        <View key={`v${x}`} style={[st.road, { left: `${x}%`, top: 0, bottom: 0, width: 2 }]} />
      ))}
      {[25, 55, 80].map((y) => (
        <View key={`h${y}`} style={[st.road, { top: `${y}%`, left: 0, right: 0, height: 2 }]} />
      ))}
      <View style={[st.me, { left: '50%', top: '50%' }]} />
      {places.map((p) => (
        <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name} onPress={() => onPick(p)} style={[st.pin, pos(p)]}>
          <StatusWheel status={p.status} size={34} />
          <T size={11} lines={1} style={st.label}>{p.name}</T>
        </Pressable>
      ))}
      {people.map((p, i) => (
        <Pressable key={p.id} accessibilityLabel="Someone nearby" onPress={() => onPerson?.()} style={[st.person, pos(p)]}>
          <PersonDot seed={i} />
        </Pressable>
      ))}
      {friends.map((f) => (
        <Pressable key={`f-${f.name}`} testID={`friend-${f.name}`} accessibilityRole="button" accessibilityLabel={f.name} onPress={() => onFriend?.(f.name)} style={[st.friend, pos(f)]}>
          <View style={{ padding: 2.5, borderRadius: 22, backgroundColor: C.green }}>
            <Initials name={f.name} size={34} />
          </View>
        </Pressable>
      ))}
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  map: { flex: 1, backgroundColor: C.map, overflow: 'hidden' },
  road: { position: 'absolute', backgroundColor: '#F7FAF6' },
  me: { position: 'absolute', width: 16, height: 16, marginLeft: -8, marginTop: -8, borderRadius: 8, backgroundColor: '#3B82F6', borderWidth: 3, borderColor: '#fff' },
  pin: { position: 'absolute', alignItems: 'center', marginLeft: -17, marginTop: -17, width: 34 },
  friend: { position: 'absolute', marginLeft: -20, marginTop: -20 },
  person: { position: 'absolute', marginLeft: -15, marginTop: -15 },
  label: { width: 110, textAlign: 'center', marginTop: 2 },
});
