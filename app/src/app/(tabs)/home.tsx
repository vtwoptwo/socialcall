import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CallFab } from '@/components/CallFab';
import { PhotoReel } from '@/components/PhotoReel';
import { Button, buzz, Initials, Notice, Press, T } from '@/components/ui';
import { StatusWheel } from '@/components/Wheel';
import { api } from '@/lib/api';
import { type Call, useCalls, wordOf } from '@/lib/calls';
import { useHere, useLoad } from '@/lib/hooks';
import { useMe } from '@/lib/me';
import { C, dayLabel, ITEM_SHORT, metres, TAB_TOP } from '@/lib/theme';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { me } = useMe();
  const { here } = useHere();
  const places = useLoad(() => api.places(here), [here.lat, here.lng]);
  const [refreshing, setRefreshing] = useState(false);
  const { signedIn, incoming, answered, helping, answer: answerCall } = useCalls();

  const list = places.data ?? [];
  const ready = list.filter((p) => p.status === 'here' && (p.distance ?? 0) < 2000);
  const nearest = ready[0];
  const count = (item: string) => list.filter((p) => p.here.includes(item as never)).length;
  const reports = [...list].filter((p) => p.lastReport).sort((a, b) => (b.lastReport ?? '').localeCompare(a.lastReport ?? ''));
  const answer = async (c: Call) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await answerCall(c).catch(() => {});
    router.push('/help');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + TAB_TOP + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 96 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={C.green}
            onRefresh={() => {
              setRefreshing(true);
              buzz('light');
              places.reload();
              setTimeout(() => setRefreshing(false), 700);
            }}
          />
        }
      >
        <View style={st.row}>
          <Press accessibilityRole="button" accessibilityLabel="You and settings" onPress={() => router.push('/me')} hitSlop={6}>
            <Initials name={me?.name || 'You'} />
            <View style={st.gear}><T size={10} color="#fff">⚙</T></View>
          </Press>
          <View style={{ flex: 1 }}>
            <T size={14} color={C.green}>{nearest ? `${nearest.address}` : 'Near you'}</T>
            <T size={22} weight="medium">{greeting()}{me?.name ? `, ${me.name}` : ''}</T>
          </View>
        </View>

        <Press accessibilityRole="button" onPress={() => router.push('/circle')} style={[st.row, { marginTop: 16 }]}>
          <View style={{ flexDirection: 'row' }}>
            {(me?.friends.length ? me.friends : ['+']).slice(0, 5).map((f, i) => (
              <View key={`${f}${i}`} style={{ marginRight: -8 }}>
                <Initials name={f} size={42} />
              </View>
            ))}
          </View>
          <T size={16} color={C.green} style={{ marginLeft: 'auto' }}>
            {me?.friends.length ? `Your circle of ${me.friends.length}` : 'Start your circle'}
          </T>
        </Press>

        {!signedIn ? (
          <Press accessibilityRole="button" onPress={() => router.push('/auth')} style={st.callCard}>
            <T size={16} color={C.sub} style={{ flex: 1 }}>Sign in to send and answer calls.</T>
            <T size={16} color={C.green}>Sign in</T>
          </Press>
        ) : null}

        {helping ? (
          <Press accessibilityRole="button" onPress={() => router.push('/help')} style={[st.callCard, { backgroundColor: C.greenPale }]}>
            <T size={17} style={{ flex: 1 }}>You're bringing {wordOf(helping.call.item)} to {helping.call.placeName || 'someone nearby'}</T>
            <T size={14} color={C.green}>Open</T>
          </Press>
        ) : null}

        {incoming.map((c) => (
          <View key={c.id} style={st.callCard}>
            <View style={{ flex: 1 }}>
              <T size={14} color={C.green}>{c.fromCircle ? 'In your circle' : 'Someone nearby'}</T>
              <T size={19} weight="medium">{c.from ? `${c.from} needs ${wordOf(c.item)}` : `Someone needs ${wordOf(c.item)}`}</T>
              <T size={14} color={C.sub}>{[c.placeName || 'Nearby', c.where].filter(Boolean).join(' · ')}</T>
            </View>
            <Button
              label={answered[c.id] ? 'Open' : c.covered ? "Someone's on it" : 'I have it'}
              kind={answered[c.id] || c.covered ? 'light' : 'dark'}
              disabled={c.covered && !answered[c.id]}
              onPress={() => (answered[c.id] ? router.push('/help') : answer(c))}
              style={{ height: 44, paddingHorizontal: 16 }}
            />
          </View>
        ))}

        <View style={st.hero}>
          <PhotoReel style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(47,107,78,0.55)', 'rgba(31,62,46,0.9)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
          <T size={12} color="#fff" style={{ letterSpacing: 1.5 }}>PLACES READY NEAR YOU</T>
          <View style={[st.row, { justifyContent: 'space-between', marginTop: 6 }]}>
            <T size={84} weight="light" color="#fff" style={{ lineHeight: 90 }}>{ready.length}</T>
            <Press accessibilityRole="button" onPress={() => nearest && router.push(`/place/${nearest.id}`)} style={st.ring}>
              <T size={13} color="#fff">Nearest</T>
              <T size={24} weight="light" color="#fff">{nearest ? metres(nearest.distance) : '–'}</T>
            </Press>
          </View>
          <View style={[st.row, { justifyContent: 'space-between', marginTop: 18 }]}>
            {['pads', 'tampons', 'bin', 'lock'].map((k) => (
              <View key={k}>
                <T size={15} weight="light" color={C.greenPale}>{k === 'lock' ? 'Locks' : k === 'bin' ? 'Bins' : ITEM_SHORT[k]}</T>
                <T size={28} weight="light" color="#fff">{count(k)}</T>
              </View>
            ))}
          </View>
        </View>

        {places.error ? <Notice text={`Can't load places: ${places.error}`} /> : null}

        <View style={[st.row, { justifyContent: 'space-between', marginTop: 26, alignItems: 'baseline' }]}>
          <T size={26} weight="medium">Reviews</T>
          <Press accessibilityRole="link" onPress={() => router.navigate('/map')} hitSlop={10}>
            <T size={16} color={C.green}>See map</T>
          </Press>
        </View>
        {reports.map((p) => (
          <Press key={p.id} accessibilityRole="button" onPress={() => router.push(`/place/${p.id}`)} style={st.report}>
            <StatusWheel status={p.status} size={48} bg={C.bg} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T size={18} weight="medium" lines={1}>{p.name}</T>
              <T size={15} color={p.status === 'missing' ? C.orange : C.green} lines={1}>{p.missing.length ? `${p.missing.map((i) => ITEM_SHORT[i]).join(', ')} missing` : p.here.map((i) => ITEM_SHORT[i]).join(', ')}</T>
            </View>
            <T size={14} color={C.sub}>{dayLabel(p.lastReport)}</T>
          </Press>
        ))}
      </ScrollView>
      <CallFab />
    </View>
  );
}

const st = StyleSheet.create({
  gear: { position: 'absolute', right: -2, bottom: -2, width: 18, height: 18, borderRadius: 9, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hero: { marginTop: 18, borderRadius: 32, padding: 24, overflow: 'hidden', backgroundColor: C.green },
  ring: { width: 112, height: 112, borderRadius: 56, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  report: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  callCard: { marginTop: 16, borderRadius: 26, backgroundColor: C.card, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
