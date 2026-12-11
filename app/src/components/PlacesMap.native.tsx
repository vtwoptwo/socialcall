import { useEffect, useState } from 'react';
import { View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import type { PlaceSummary } from '@/lib/api';
import type { Person } from '@/lib/calls';
import { PersonDot } from './PersonDot';
import { Initials } from './ui';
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

export function PlacesMap({ places, center, onPick, people = [], showsUser = false, friends = [], onFriend, onPerson, onMapPress, bottomInset = 0 }: MapProps) {
  // Custom marker views are snapshotted; let them redraw until the SVG has
  // painted, then freeze them so the map stays smooth.
  const [settle, setSettle] = useState(true);
  const key = places.map((p) => `${p.id}${p.status}`).join() + friends.map((f) => f.name).join();
  useEffect(() => {
    setSettle(true);
    const t = setTimeout(() => setSettle(false), 2500);
    return () => clearTimeout(t);
  }, [key]);
  return (
    <MapView
      style={{ flex: 1 }}
      initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
      showsUserLocation={showsUser}
      // The sheet overlaps the map's bottom edge; keep Apple's legal link above it.
      mapPadding={{ top: 0, left: 0, right: 0, bottom: bottomInset }}
      onPress={(e) => {
        if (e.nativeEvent.action === 'marker-press') return;
        onMapPress?.();
      }}
      showsPointsOfInterests={false}
    >
      {places.map((p) => (
        <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.name} onPress={() => onPick(p)} tracksViewChanges={settle} anchor={{ x: 0.5, y: 0.5 }}>
          <StatusWheel status={p.status} size={34} />
        </Marker>
      ))}
      {people.map((p, i) => (
        <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges onPress={() => onPerson?.()}>
          <PersonDot seed={i} />
        </Marker>
      ))}
      {friends.map((f) => (
        <Marker key={`f-${f.name}`} zIndex={20} coordinate={{ latitude: f.lat, longitude: f.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={settle} onPress={() => onFriend?.(f.name)}>
          <View testID={`friend-${f.name}`} accessibilityLabel={f.name} style={{ padding: 2.5, borderRadius: 22, backgroundColor: '#2F6B4E' }}>
            <Initials name={f.name} size={34} />
          </View>
        </Marker>
      ))}
    </MapView>
  );
}
