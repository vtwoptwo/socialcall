import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PickMap } from '@/components/PickMap';
import { BackButton, Button, Notice, Pill, Press, T } from '@/components/ui';
import { StatusWheel } from '@/components/Wheel';
import { api } from '@/lib/api';
import type { Spot } from '@/lib/calls';
import { useHere, useKeyboardHeight, useLoad } from '@/lib/hooks';
import { useMe } from '@/lib/me';
import { C, distanceM, F, metres } from '@/lib/theme';

const KINDS = ['Toilets', 'Library', 'Café', 'Lecture hall', 'Gym', 'College', 'Other'];

// Add a place that isn't on SocialCall yet. The phone suggests a name for the
// spot (Apple's geocoder, no account needed); places already listed close by
// come first so the same toilets aren't added twice.
export default function NewPlace() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { photo } = useLocalSearchParams<{ photo?: string }>();
  const { here } = useHere();
  const { me, session } = useMe();
  const [pin, setPin] = useState<Spot>(here);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [kind, setKind] = useState('Toilets');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const all = useLoad(() => api.places(here), [here.lat, here.lng]);

  useEffect(() => setPin(here), [here]);

  // Suggest a name for wherever the pin is.
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const [g] = await Location.reverseGeocodeAsync({ latitude: pin.lat, longitude: pin.lng });
        if (!alive || !g) return;
        const street = [g.streetNumber, g.street].filter(Boolean).join(' ');
        setAddress([street, g.city].filter(Boolean).join(', '));
        if (!touched && g.name && g.name !== street) setName(g.name);
      } catch {
        /* no suggestion, that's fine */
      }
    }, 500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [pin.lat, pin.lng, touched]);

  const close = useMemo(
    () => (all.data ?? []).filter((p) => distanceM(pin, p) < 150).slice(0, 3),
    [all.data, pin],
  );
  const canWrite = !!me?.demo || !!session;
  const withPhoto = (id: number) => (photo ? `/report/${id}?photo=${encodeURIComponent(photo)}` : `/report/${id}`);

  const add = async () => {
    setBusy(true);
    setError(null);
    try {
      const id = await api.addPlace({ name, kind: kind === 'Other' ? '' : kind, address, lat: pin.lat, lng: pin.lng });
      router.replace(withPhoto(id) as never);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 140 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <View style={st.head}>
          <BackButton close />
          <T size={19} weight="medium">New place</T>
          <View style={{ width: 44 }} />
        </View>

        <PickMap start={here} onMove={setPin} />
        <T size={14} color={C.sub} style={{ marginTop: 8 }}>Move the map so the pin sits on the place.</T>

        {close.length ? (
          <View style={{ marginTop: 18 }}>
            <T size={17} weight="medium">Already here?</T>
            {close.map((p) => (
              <Press key={p.id} accessibilityRole="button" onPress={() => router.replace(withPhoto(p.id) as never)} style={st.row}>
                <StatusWheel status={p.status} size={36} bg={C.bg} />
                <View style={{ flex: 1 }}>
                  <T size={17} lines={1}>{p.name}</T>
                  <T size={14} color={C.sub}>{metres(distanceM(pin, p))} from the pin</T>
                </View>
                <T size={15} color={C.green}>Review</T>
              </Press>
            ))}
          </View>
        ) : null}

        <T size={17} weight="medium" style={{ marginTop: 20, marginBottom: 8 }}>Name</T>
        <TextInput
          testID="place-name"
          clearButtonMode="while-editing"
          selectTextOnFocus
          accessibilityLabel="Place name"
          value={name}
          onChangeText={(v) => {
            setTouched(true);
            setName(v);
          }}
          placeholder="For example: Sidgwick Site, Room 2 toilets"
          placeholderTextColor="#8A968D"
          maxLength={120}
          style={st.input}
        />
        {address ? <T size={14} color={C.sub} style={{ marginTop: 6 }}>{address}</T> : null}

        <T size={17} weight="medium" style={{ marginTop: 18, marginBottom: 8 }}>What is it?</T>
        <View style={st.wrap}>
          {KINDS.map((k) => <Pill key={k} label={k} selected={kind === k} onPress={() => setKind(k)} />)}
        </View>
        {!canWrite ? <Notice text="Sign in with your Cambridge email to add places." /> : null}
        {error ? <Notice text={error} /> : null}
      </ScrollView>
      <View style={[st.footer, { paddingBottom: kb ? kb + 8 : insets.bottom + 14 }]}>
        <Button
          label={canWrite ? 'Add and review it' : 'Sign in'}
          onPress={canWrite ? add : () => router.push('/auth')}
          disabled={canWrite && name.trim().length < 2}
          busy={busy}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderBottomWidth: 1, borderBottomColor: C.line },
  input: { height: 54, borderRadius: 27, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, paddingHorizontal: 18, fontFamily: F.regular, fontSize: 17, color: C.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 20, paddingTop: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
});
