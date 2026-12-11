import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {Image, Linking, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Button, Notice, Pill, Press, T } from '@/components/ui';
import { SpinningWheel, Wheel } from '@/components/Wheel';
import { api, type Found, type Item } from '@/lib/api';
import { useLoad, useKeyboardHeight } from '@/lib/hooks';
import { useMe } from '@/lib/me';
import { takePhoto } from '@/lib/photo';
import { C, F, ITEM_LABEL } from '@/lib/theme';

const ITEMS: Item[] = ['pads', 'tampons', 'bin', 'lock'];

export default function Report() {
  const { id, photo: given } = useLocalSearchParams<{ id: string; photo?: string }>();
  const [photo, setPhoto] = useState<string | null>(given ?? null);
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { data: p } = useLoad(() => api.place(id), [id]);
  const [found, setFound] = useState<Partial<Record<Item, Found>>>({});
  const [note, setNote] = useState('');
  const [others, setOthers] = useState<{ label: string; found?: Found }[]>([]);
  const setOther = (i: number, o: Partial<{ label: string; found?: Found }>) => setOthers((xs) => xs.map((x, j) => (j === i ? { ...x, ...o } : x)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { me, session, bump } = useMe();

  const toggle = (k: Item, v: Found) => setFound((f) => ({ ...f, [k]: f[k] === v ? undefined : v }));
  const ready = others.filter((o) => o.found && o.label.trim().length >= 2) as { label: string; found: Found }[];
  const any = Object.values(found).some(Boolean) || ready.length > 0;

  const post = async () => {
    setBusy(true);
    setError(null);
    try {
      const clean = Object.fromEntries(Object.entries(found).filter(([, v]) => v)) as Partial<Record<Item, Found>>;
      await api.report(id, clean, note, photo ?? undefined, ready);
      bump('reviews');
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const google = () =>
    Linking.openURL(p?.googleReviewUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p?.name} ${p?.address}`)}`);

  // OpenStreetMap already has a tag for free period products at a toilet
  // (toilets:menstrual_products). MapComplete's toilets map asks that question,
  // so this opens it at the place and lets a volunteer record what was found.
  const osm = () =>
    p && Linking.openURL(`https://mapcomplete.org/toilets?z=19&lat=${p.lat}&lon=${p.lng}`);

  if (!session && !me?.demo) {
    return (
      <View style={[st.root, { paddingTop: insets.top + 80, paddingHorizontal: 28 }]}>
        <BackButton close style={{ position: 'absolute', right: 20, top: insets.top + 12 }} />
        <T size={30} weight="light" style={{ lineHeight: 36 }}>Reviews need an account.</T>
        <T size={16} weight="light" color={C.sub} style={{ marginTop: 8 }}>
          Only so nobody can flood a place with fake reviews. The review itself stores no account, name or date of yours, just the day.
        </T>
        <Button label="Sign in or create one" onPress={() => router.replace('/auth')} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (done) {
    return (
      <View style={[st.root, { paddingTop: insets.top + 80, paddingHorizontal: 28, alignItems: 'center' }]}>
        <SpinningWheel size={88} />
        <T size={30} weight="light" style={{ textAlign: 'center', marginTop: 22, lineHeight: 36 }}>Posted. Thank you.</T>
        <T size={16} weight="light" color={C.sub} style={{ textAlign: 'center', marginTop: 8 }}>
          {p?.name ?? 'The place'} is listed with what you found. Nothing about you was saved with it.
        </T>
        <View style={{ alignSelf: 'stretch', marginTop: 'auto', marginBottom: insets.bottom + 20, gap: 10 }}>
          <T size={13} color={C.sub} style={{ textAlign: 'center' }}>Google only accepts reviews from your own account, and it shows your Google name. Post there only if you're happy with that.</T>
          <Button label="Also post on Google Maps" kind="outline" onPress={google} />
          <Button label="Also add to OpenStreetMap" kind="outline" onPress={osm} />
          <T size={13} color={C.sub} style={{ textAlign: 'center' }}>Opens MapComplete's toilet map, where anyone can record whether free products are there.</T>
          <Button label="Done" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View style={st.root}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 130 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
        <View style={st.top}>
          <BackButton close />
          <T size={17} weight="medium">New report</T>
          <View style={{ width: 44 }} />
        </View>
        <LinearGradient colors={['#457A5E', '#2A523D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.card}>
          <View style={{ flex: 1 }}>
            <T size={13} color="#fff" style={{ letterSpacing: 1.5 }}>YOUR REVIEW</T>
            <T size={28} weight="light" color="#fff" style={{ lineHeight: 32, marginTop: 4 }}>{p?.name ?? ''}</T>
            <T size={15} color={C.greenPale}>{p?.area}</T>
          </View>
          <Wheel size={72} variant="line" color="#fff" />
        </LinearGradient>

        <T size={22} weight="medium" style={{ marginTop: 22, marginBottom: 4 }}>What did you find?</T>
        {ITEMS.map((k) => (
          <View key={k} style={st.row}>
            <T size={18} style={{ flex: 1 }}>{ITEM_LABEL[k]}</T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pill label="Yes" selected={found[k] === 'here'} onPress={() => toggle(k, 'here')} />
              <Pill label="No" tone="orange" selected={found[k] === 'missing'} onPress={() => toggle(k, 'missing')} />
            </View>
          </View>
        ))}
        {others.map((o, i) => (
          <View key={i} style={st.row}>
            <TextInput
              testID={`other-${i}`}
              value={o.label}
              onChangeText={(v) => setOther(i, { label: v })}
              placeholder="Soap, a hook, a mirror…"
              placeholderTextColor={C.sub}
              maxLength={40}
              autoFocus={!o.label}
              style={st.otherInput}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pill label="Yes" selected={o.found === 'here'} onPress={() => setOther(i, { found: o.found === 'here' ? undefined : 'here' })} />
              <Pill label="No" tone="orange" selected={o.found === 'missing'} onPress={() => setOther(i, { found: o.found === 'missing' ? undefined : 'missing' })} />
            </View>
          </View>
        ))}
        {others.length < 3 ? (
          <Press testID="add-other" accessibilityRole="button" onPress={() => setOthers((xs) => [...xs, { label: '' }])} style={st.otherAdd}>
            <T size={22} weight="light" color={C.green}>+</T>
            <T size={17} color={C.green}>Something else</T>
          </Press>
        ) : null}
        <T size={17} weight="medium" style={{ marginTop: 22, marginBottom: 8 }}>A photo of the place (optional)</T>
        {photo ? (
          <View>
            <Image source={{ uri: photo }} style={st.photo} />
            <Press accessibilityRole="button" onPress={() => setPhoto(null)} style={st.photoX}>
              <T size={14} color="#fff">Remove</T>
            </Press>
          </View>
        ) : (
          <Press
            accessibilityRole="button"
            onPress={async () => {
              const r = await takePhoto();
              if (r && 'uri' in r) setPhoto(r.uri);
              else if (r) setError(r.error);
            }}
            style={st.addPhoto}
          >
            <T size={16} color={C.green}>Take a photo</T>
          </Press>
        )}
        <T size={13} color={C.sub} style={{ marginTop: 6 }}>Only what the place provides: a dispenser, a bin. Never people.</T>
        <T size={17} weight="medium" style={{ marginTop: 22, marginBottom: 2 }}>A note (optional)</T>
        <TextInput
          accessibilityLabel="A note about the place"
          value={note}
          onChangeText={setNote}
          maxLength={280}
          multiline
          placeholder="For example: the dispenser is empty"
          placeholderTextColor="#8A968D"
          style={st.input}
        />
        <T size={14} color={C.sub} style={{ marginTop: 10 }}>Posted anonymously.</T>
        {error ? <Notice text={error} /> : null}
      </ScrollView>
      <View style={[st.actions, { bottom: kb ? kb + 12 : insets.bottom + 20 }]}>
        <Button label="Post review" onPress={post} disabled={!any} busy={busy} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  otherInput: { flex: 1, fontFamily: F.regular, fontSize: 18, color: C.ink, paddingVertical: 8, marginRight: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  otherAdd: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52 },
  photo: { width: '100%', height: 200, borderRadius: 20, backgroundColor: C.map },
  photoX: { position: 'absolute', right: 10, top: 10, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 12, paddingVertical: 6 },
  addPhoto: { height: 56, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: C.green, alignItems: 'center', justifyContent: 'center' },
  root: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  card: { borderRadius: 28, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderBottomWidth: 1, borderBottomColor: C.line },
  input: { marginTop: 8, minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: '#fff', padding: 12, fontFamily: F.regular, fontSize: 16, color: C.ink, textAlignVertical: 'top' },
  actions: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', gap: 10 },
});
