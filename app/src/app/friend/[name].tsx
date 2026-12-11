import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MeetMap } from '@/components/MeetMap';
import { BackButton, Button, Initials, T } from '@/components/ui';
import { useCalls } from '@/lib/calls';
import { useHere } from '@/lib/hooks';
import { C, distanceM, metres } from '@/lib/theme';

// A friend: where they are (only if they chose to show it), how far, and a
// way to message them. Nothing here is stored on a server.
export default function FriendScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const insets = useSafeAreaInsets();
  const { here } = useHere();
  const { friendSpots } = useCalls();
  const spot = friendSpots[name];
  const d = spot ? distanceM(here, spot) : null;
  const mins = d != null ? Math.max(1, Math.round(d / 80)) : null;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8 }}>
      <View style={st.head}>
        <BackButton />
      </View>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <Initials name={name} size={88} />
        <T size={30} weight="medium" style={{ marginTop: 12 }}>{name}</T>
        <T size={17} color={C.sub} style={{ marginTop: 2 }}>
          {d != null ? `${metres(d)} away · about ${mins} min walk` : 'Location not shared right now'}
        </T>
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
        {spot ? (
          <MeetMap me={here} them={spot} name={name} height={300} />
        ) : (
          <View style={st.empty}>
            <T size={16} color={C.sub} style={{ textAlign: 'center' }}>{name} shows up here when their app is open and they've switched on “Show me nearby”.</T>
          </View>
        )}
      </View>
      <View style={[st.actions, { bottom: insets.bottom + 20 }]}>
        <Button label={`Message ${name}`} onPress={() => router.push(`/chat/${encodeURIComponent(`dm:${name}`)}`)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  head: { paddingHorizontal: 16, height: 48, justifyContent: 'center' },
  empty: { height: 200, borderRadius: 24, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', padding: 24 },
  actions: { position: 'absolute', left: 20, right: 20, flexDirection: 'row' },
});
