import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import type { Spot } from '@/lib/calls';
import { C } from '@/lib/theme';
import { Initials } from './ui';

// You and one other person on a map, framed so both are visible, with a
// dashed line between you.
export function MeetMap({ me, them, name, height = 220 }: { me: Spot; them: Spot; name: string; height?: number }) {
  const map = useRef<MapView>(null);
  const ready = useRef(false);
  const lastFit = useRef<number | null>(null);
  // Frame both people; refit only when the gap changes a lot, and stop
  // zooming in once they're close, so the map doesn't jump around.
  const fit = (force = false) => {
    if (!ready.current) return;
    const d = Math.hypot((me.lat - them.lat) * 111000, (me.lng - them.lng) * 68000);
    const prev = lastFit.current;
    if (!force && prev != null && (d < 60 || Math.abs(d - prev) / prev < 0.3)) return;
    lastFit.current = Math.max(d, 60);
    const pad = Math.max(0.0006, Math.abs(me.lat - them.lat) * 0.15);
    map.current?.fitToCoordinates(
      [
        { latitude: me.lat + pad, longitude: me.lng + pad },
        { latitude: them.lat - pad, longitude: them.lng - pad },
        { latitude: me.lat - pad, longitude: me.lng - pad },
        { latitude: them.lat + pad, longitude: them.lng + pad },
      ],
      { edgePadding: { top: 50, right: 50, bottom: 50, left: 50 }, animated: !force },
    );
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: refit as people move
  useEffect(() => fit(), [me.lat, me.lng, them.lat, them.lng]);
  return (
    <View style={{ height, borderRadius: 24, overflow: 'hidden' }}>
      <MapView
        ref={map}
        style={{ flex: 1 }}
        onMapReady={() => {
          ready.current = true;
          fit(true);
        }}
        initialRegion={{ latitude: (me.lat + them.lat) / 2, longitude: (me.lng + them.lng) / 2, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
        showsPointsOfInterests={false}
      >
        <Polyline coordinates={[{ latitude: me.lat, longitude: me.lng }, { latitude: them.lat, longitude: them.lng }]} strokeColor={C.green} strokeWidth={3} lineDashPattern={[6, 6]} />
        <Marker coordinate={{ latitude: me.lat, longitude: me.lng }} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#3B82F6', borderWidth: 3, borderColor: '#fff' }} />
        </Marker>
        <Marker coordinate={{ latitude: them.lat, longitude: them.lng }} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={{ padding: 3, borderRadius: 26, backgroundColor: C.green }}>
            <Initials name={name} size={40} />
          </View>
        </Marker>
      </MapView>
    </View>
  );
}
