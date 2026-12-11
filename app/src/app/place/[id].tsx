import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {Keyboard, Linking, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PLACE_PHOTO } from '@/components/PhotoReel';
import { BackButton, Button, Notice, Press, T, TileAvatar } from '@/components/ui';
import { StatusWheel, Wheel } from '@/components/Wheel';
import { api, type Post } from '@/lib/api';
import { useHere, useLoad } from '@/lib/hooks';
import { useMe } from '@/lib/me';
import { C, dayLabel, F, ITEM_SHORT, metres } from '@/lib/theme';

// A place page shows what was found, never a score. Below it is an open thread
// where anyone signed in can thank the place, add detail, or (if they run it)
// say what they changed. Nobody's post is verified and nobody's name is shown.
export default function Place() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { here } = useHere();
  const { session, bump } = useMe();
  const [v, setV] = useState(0);
  const { data: p, error } = useLoad(() => api.place(id, here), [id, here.lat, here.lng, v]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});

  const google = () => {
    const url = p?.googleReviewUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p?.name} ${p?.address}`)}`;
    Linking.openURL(url);
  };
  const latestNote = p?.notes[0];
  const scroll = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardWillShow', () => setTyping(true));
    const b = Keyboard.addListener('keyboardWillHide', () => setTyping(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  const post = async () => {
    setBusy(true);
    setPostError(null);
    try {
      await api.post(Number(id), draft);
      bump('posts');
      setDraft('');
      Keyboard.dismiss();
      setV((x) => x + 1);
    } catch (e) {
      setPostError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const flag = async (r: Post) => {
    setFlagged((f) => ({ ...f, [r.id]: true }));
    await api.flag(r.id).catch(() => {});
  };
  const remove = async (r: Post) => {
    await api.deleteOwn('reply', r.id).catch((e) => setPostError((e as Error).message));
    setV((x) => x + 1);
  };

  const items = (['pads', 'tampons', 'bin', 'lock'] as const).filter((k) => p?.items[k]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        ref={scroll as never}
        contentContainerStyle={{ paddingBottom: typing ? 24 : 130 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <LinearGradient colors={['#457A5E', '#2A523D']} style={[st.hero, { paddingTop: insets.top + 64 }]}>
          {p && (p.imageUrl || PLACE_PHOTO[p.name]) ? (
            <>
              <Image source={p.imageUrl ? { uri: p.imageUrl } : PLACE_PHOTO[p.name]} style={StyleSheet.absoluteFill} contentFit="cover" />
              <LinearGradient colors={['rgba(31,42,36,0.15)', 'rgba(31,42,36,0.7)']} style={StyleSheet.absoluteFill} />
            </>
          ) : null}
          <View style={st.bigWheel} pointerEvents="none">
            <Wheel size={240} variant="line" color="rgba(255,255,255,0.16)" />
          </View>
          <StatusWheel status={p?.status ?? 'unknown'} size={72} bg="#fff" />
          <T size={18} weight="medium" color="#fff" style={{ marginTop: 14 }}>
            {p?.status === 'missing' ? 'Something is missing' : p?.status === 'here' ? 'Products here' : 'No reviews yet'}
          </T>
        </LinearGradient>
        <BackButton style={{ position: 'absolute', left: 16, top: insets.top + 8 }} />

        {p ? (
          <View style={{ paddingHorizontal: 20 }}>
            {latestNote ? (
              <View style={st.latest}>
                <TileAvatar seed={`note-${latestNote.id}`} size={40} />
                <T size={17} style={{ flex: 1, lineHeight: 23 }}>{latestNote.note}</T>
                <T size={14} color={C.sub}>{dayLabel(latestNote.day)}</T>
              </View>
            ) : null}

            <T size={34} weight="light" style={{ lineHeight: 40, marginTop: 22 }}>{p.name}</T>
            <T size={16} color={C.green} style={{ marginTop: 4 }}>{[metres(p.distance), p.runBy ? `Run by ${p.runBy}` : p.area].filter(Boolean).join(' · ')}</T>

            <View style={st.card}>
              {items.map((k, n) => {
                const it = p.items[k]!;
                const missing = it.found === 'missing';
                return (
                  <View key={k} style={[st.line, n === items.length - 1 && { borderBottomWidth: 0 }]}>
                    <StatusWheel status={it.found} size={30} bg={C.card} />
                    <T size={18} style={{ flex: 1 }}>{ITEM_SHORT[k]}</T>
                    <T size={15} color={missing ? C.orange : C.green}>
                      {missing ? `Missing since ${dayLabel(it.since)}` : `Seen ${/^(Today|Yesterday)$/.test(dayLabel(it.day)) ? dayLabel(it.day).toLowerCase() : dayLabel(it.day)}`}
                    </T>
                  </View>
                );
              })}
              {p.others.map((o) => (
                <View key={o.label} style={st.line}>
                  <StatusWheel status={o.found} size={30} bg={C.card} />
                  <T size={18} style={{ flex: 1 }}>{o.label}</T>
                  <T size={15} color={o.found === 'missing' ? C.orange : C.green}>{o.found === 'missing' ? 'Missing' : 'Seen'} {dayLabel(o.day).toLowerCase()}</T>
                </View>
              ))}
              {items.length === 0 && p.others.length === 0 ? <T size={16} color={C.sub}>Nobody has reviewed this place yet.</T> : null}
            </View>
            {p.sample ? <T size={13} color={C.sub} style={{ marginTop: 8 }}>Includes sample reviews.</T> : null}
            {p.photos.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }} contentContainerStyle={{ gap: 10 }}>
                {p.photos.map((u) => <Image key={u} source={{ uri: u }} style={st.shot} />)}
              </ScrollView>
            ) : null}

            <View style={st.threadHead}>
              <T size={26} weight="medium">Thread</T>
              <T size={15} color={C.sub}>{p.thread.length ? `${p.thread.length} anonymous` : 'Anonymous'}</T>
            </View>
            {p.thread.length === 0 ? <T size={17} color={C.sub} style={{ marginTop: 8 }}>Nothing yet. Say thanks or add detail.</T> : null}
            {p.thread.map((r) => (
              <View key={r.id} style={st.postRow}>
                <TileAvatar seed={`post-${r.id}`} size={44} />
                <View style={st.post}>
                  <T size={18} style={{ lineHeight: 25 }}>{r.body}</T>
                  <View style={st.postMeta}>
                    <T size={14} color={C.sub} style={{ flex: 1 }}>{dayLabel(r.day)}{r.sample ? ' · sample' : ''}</T>
                    {r.mine ? (
                      <Press accessibilityRole="button" onPress={() => remove(r)} hitSlop={10}><T size={14} color={C.orange}>Delete</T></Press>
                    ) : session && !r.sample ? (
                      <Press accessibilityRole="button" disabled={flagged[r.id]} onPress={() => flag(r)} hitSlop={10}>
                        <T size={14} color={C.sub}>{flagged[r.id] ? 'Flagged' : 'Flag'}</T>
                      </Press>
                    ) : null}
                  </View>
                </View>
              </View>
            ))}

            {session ? (
              <View style={st.composer}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  onFocus={() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 300)}
                  placeholder="Write anonymously…"
                  placeholderTextColor="#8A968D"
                  maxLength={500}
                  multiline
                  style={st.input}
                />
                <Press
                  accessibilityRole="button"
                  accessibilityLabel="Post anonymously"
                  disabled={!draft.trim() || busy}
                  onPress={post}
                  style={[st.send, (!draft.trim() || busy) && { opacity: 0.35 }]}
                >
                  <T size={20} color="#fff">↑</T>
                </Press>
              </View>
            ) : (
              <Press accessibilityRole="button" onPress={() => router.push('/auth')} style={{ marginTop: 16 }}>
                <T size={17} color={C.green}>Sign in to post</T>
              </Press>
            )}
            {postError ? <Notice text={postError} /> : null}
          </View>
        ) : error ? (
          <View style={{ padding: 24 }}><Notice text={error} /></View>
        ) : null}
      </ScrollView>
      {typing ? null : (
        <View style={[st.actions, { bottom: insets.bottom + 16 }]}>
          <Button label="Add a review" onPress={() => router.push(session ? `/report/${id}` : '/auth')} style={{ flex: 1 }} />
          <Button label="Google" kind="outline" onPress={google} style={{ backgroundColor: C.bg }} />
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  shot: { width: 150, height: 150, borderRadius: 18, backgroundColor: C.map },
  hero: { height: 320, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  bigWheel: { position: 'absolute', right: -60, bottom: -70 },
  latest: { marginTop: -40, borderRadius: 24, backgroundColor: C.card, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: '#28503C', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  card: { marginTop: 18, borderRadius: 24, backgroundColor: C.card, paddingHorizontal: 16, paddingVertical: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderBottomWidth: 1, borderBottomColor: C.line },
  threadHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 32, marginBottom: 4 },
  postRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 12 },
  post: { flex: 1, borderRadius: 22, borderTopLeftRadius: 6, backgroundColor: C.card, padding: 14, gap: 8 },
  postMeta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 16 },
  input: { flex: 1, minHeight: 52, maxHeight: 140, borderRadius: 26, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, paddingHorizontal: 18, paddingTop: 15, paddingBottom: 15, fontFamily: F.regular, fontSize: 17, color: C.ink },
  send: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.dark, alignItems: 'center', justifyContent: 'center' },
  actions: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', gap: 10 },
});
