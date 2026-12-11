import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Press, T } from '@/components/ui';
import { StatusWheel } from '@/components/Wheel';
import { api } from '@/lib/api';
import { useHere, useLoad } from '@/lib/hooks';
import { takePhoto } from '@/lib/photo';
import { C, ITEM_SHORT, metres, TAB_TOP } from '@/lib/theme';

// The + tab: photograph what a place has (or hasn't), then say where it is.
// The camera opens as soon as the tab does.
export default function Add() {
  const insets = useSafeAreaInsets();
  const { here } = useHere();
  const near = useLoad(() => api.places(here), [here.lat, here.lng]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  const opened = useRef(false);

  const shoot = useCallback(async () => {
    const r = await takePhoto();
    if (r && 'uri' in r) setPhoto(r.uri);
    else if (r) setNote(r.error);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!opened.current) {
        opened.current = true;
        shoot();
      }
      return () => {
        // Start fresh next time the tab opens.
        opened.current = false;
        setPhoto(null);
        setSkipped(false);
        setNote(null);
      };
    }, [shoot]),
  );

  const q = (id: number) => (photo ? `/report/${id}?photo=${encodeURIComponent(photo)}` : `/report/${id}`);
  const fresh = photo ? `/place/new?photo=${encodeURIComponent(photo)}` : '/place/new';
  const places = (near.data ?? []).slice(0, 5);
  const ready = photo || skipped;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + TAB_TOP + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
      <T size={34} weight="light">{ready ? 'Where is this?' : 'Review a place'}</T>
      <T size={16} color={C.sub} style={{ marginTop: 4 }}>
        {ready ? 'Pick the place, then say what you found.' : 'Photograph what the place has, or what’s missing.'}
      </T>

      {photo ? (
        <View style={{ marginTop: 18 }}>
          <Image source={{ uri: photo }} style={st.photo} />
          <Press accessibilityRole="button" onPress={shoot} style={st.retake}>
            <T size={14} color="#fff">Retake</T>
          </Press>
        </View>
      ) : !skipped ? (
        <View style={{ marginTop: 18, gap: 10 }}>
          <Press accessibilityRole="button" accessibilityLabel="Take a photo" onPress={shoot} style={st.camera}>
            <View style={st.lens} />
            <T size={18} weight="medium" style={{ marginTop: 14 }}>Take a photo</T>
            <T size={14} color={C.sub} style={{ marginTop: 2 }}>A dispenser, a bin, a lock. Never people.</T>
          </Press>
          {note ? <T size={14} color={C.orange}>{note}</T> : null}
          <Button label="Skip the photo" kind="outline" onPress={() => setSkipped(true)} />
        </View>
      ) : null}

      {ready ? (
        <View style={{ marginTop: 20 }}>
          {places.map((p) => (
            <Press key={p.id} accessibilityRole="button" onPress={() => router.push(q(p.id) as never)} style={st.row}>
              <StatusWheel status={p.status} size={40} bg={C.bg} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T size={18} weight="medium" lines={1}>{p.name}</T>
                <T size={15} color={p.missing.length ? C.orange : C.sub} lines={1}>
                  {p.missing.length ? `${p.missing.map((i) => ITEM_SHORT[i]).join(', ')} missing` : p.kind || 'Place'}
                </T>
              </View>
              <T size={15} color={C.sub}>{metres(p.distance)}</T>
            </Press>
          ))}
          <Press accessibilityRole="button" onPress={() => router.push(fresh as never)} style={[st.row, { borderBottomWidth: 0 }]}>
            <View style={st.newIcon}><T size={26} weight="light" color={C.green}>+</T></View>
            <View style={{ flex: 1 }}>
              <T size={18} weight="medium">A place that isn’t listed</T>
              <T size={15} color={C.sub}>Add it to the map</T>
            </View>
          </Press>
        </View>
      ) : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  photo: { width: '100%', height: 260, borderRadius: 24, backgroundColor: C.map },
  retake: { position: 'absolute', right: 12, top: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 14, paddingVertical: 7 },
  camera: { height: 220, borderRadius: 28, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  lens: { width: 64, height: 64, borderRadius: 32, borderWidth: 6, borderColor: C.green, backgroundColor: '#E3F0E8' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70, borderBottomWidth: 1, borderBottomColor: C.line },
  newIcon: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: C.green, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
