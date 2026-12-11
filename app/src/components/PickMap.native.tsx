import MapView from 'react-native-maps';
import { StyleSheet, View } from 'react-native';
import type { Spot } from '@/lib/calls';
import { StatusWheel } from './Wheel';

// Drag the map; the place is wherever the pin in the middle sits.
export function PickMap({ start, onMove, height = 260 }: { start: Spot; onMove: (s: Spot) => void; height?: number }) {
  return (
    <View style={{ height, borderRadius: 24, overflow: 'hidden' }}>
      <MapView
        style={{ flex: 1 }}
        initialRegion={{ latitude: start.lat, longitude: start.lng, latitudeDelta: 0.004, longitudeDelta: 0.004 }}
        showsPointsOfInterests
        onRegionChangeComplete={(r) => onMove({ lat: r.latitude, lng: r.longitude })}
      />
      <View pointerEvents="none" style={st.pin}>
        <StatusWheel status="unknown" size={40} />
        <View style={st.stick} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  pin: { position: 'absolute', left: '50%', top: '50%', marginLeft: -20, marginTop: -52, alignItems: 'center' },
  stick: { width: 3, height: 12, backgroundColor: '#5D6B61', borderRadius: 2 },
});
