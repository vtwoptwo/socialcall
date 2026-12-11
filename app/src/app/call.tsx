import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Megaphone, Rings } from '@/components/CallArt';
import { BackButton, Button, Initials, Notice, Pill, T } from '@/components/ui';
import { api } from '@/lib/api';
import { CALL_ITEMS, CALLER_SAYS, type CallItem, CIRCLE_FIRST_MS, useCalls, wordOf } from '@/lib/calls';
import { useHere, useLoad, useKeyboardHeight } from '@/lib/hooks';
import { MeetMap } from '@/components/MeetMap';
import { C, distanceM, F, metres } from '@/lib/theme';

export default function CallScreen() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { here } = useHere();
  const { signedIn, canNearby, mine, helper, said, send, end, say, meet } = useCalls();
  const [item, setItem] = useState<CallItem>('pad');
  const [audience, setAudience] = useState<'circle' | 'nearby'>('nearby');
  const [where, setWhere] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const places = useLoad(() => api.places(here), [here.lat, here.lng]);
  const place = places.data?.[0];
  const atPlace = place && (place.distance ?? 9999) < 300 ? place.name : '';
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const circleOnly = !!CALL_ITEMS.find((i) => i.k === item)?.circleOnly;
  const to = circleOnly || !canNearby ? 'circle' : audience;

  const onSend = async () => {
    setBusy(true);
    setError(null);
    try {
      await send({ item, audience: to, placeName: atPlace, where });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!signedIn) {
    return (
      <View style={[st.green, { paddingTop: insets.top + 16, paddingHorizontal: 24 }]}>
        <Rings />
        <T size={32} weight="light" color="#fff" style={{ marginTop: 120, lineHeight: 38 }}>Calls need an account.</T>
        <T size={16} weight="light" color={C.greenPale} style={{ marginTop: 10 }}>
          So that strangers can't flood a room with fake calls. Your account is never shown to anyone outside your circle, and calls are never saved.
        </T>
        <View style={[st.actions, { bottom: kb ? kb + 12 : insets.bottom + 20 }]}>
          <Button label="Sign in or create one" kind="white" onPress={() => router.replace('/auth')} style={{ flex: 1 }} />
        </View>
      </View>
    );
  }

  if (mine) {
    const left = Math.max(0, mine.expiresAt - now);
    const mm = Math.floor(left / 60000);
    const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
    const widening = mine.audience === 'nearby' && now - mine.createdAt < CIRCLE_FIRST_MS;
    return (
      <View style={[st.green, { paddingTop: insets.top + 16 }]}>
        <Rings />
        <T size={15} color={C.greenPale} style={{ textAlign: 'center' }}>You called for {wordOf(mine.item)}</T>
        {helper && meet ? (
          <View style={{ marginHorizontal: 20, marginTop: 16 }}>
            <MeetMap me={here} them={meet} name={helper.name} height={230} />
          </View>
        ) : (
          <View style={{ alignItems: 'center', marginTop: 50 }}>
            {helper ? <Initials name={helper.name} size={110} /> : <View style={st.waiting}><Megaphone size={44} color={C.green} /></View>}
          </View>
        )}
        <T size={32} weight="light" color="#fff" style={{ textAlign: 'center', marginTop: helper && meet ? 16 : 28, lineHeight: 38, paddingHorizontal: 20 }}>
          {helper && meet ? `Walk to ${helper.name}, ${metres(distanceM(here, meet))}` : helper ? `${helper.name} has it` : widening ? 'Your circle hears it first' : mine.audience === 'nearby' ? 'Your circle and people nearby' : 'Your circle has it'}
        </T>
        <T size={16} weight="light" color={C.greenPale} style={{ textAlign: 'center', marginTop: 6, paddingHorizontal: 24 }}>
          {helper
            ? `${helper.name} stays put and waits for you. Handoff number ${mine.handoff}.`
            : widening
              ? 'In under 2 minutes, people nearby see it too, without your name.'
              : 'Keep the app open while you wait.'}
        </T>
        {said.length ? (
          <View style={st.said}>
            {said.slice(-3).map((s) => (
              <T key={s.at} size={16} color={C.ink} style={[st.bubble, { alignSelf: s.from === 'caller' ? 'flex-end' : 'flex-start' }]}>
                {s.from === 'caller' ? 'You' : helper?.name ?? 'Helper'}: {s.text}
              </T>
            ))}
          </View>
        ) : null}
        <View style={st.timer}>
          <T size={16} color="#fff">Gone in {mm}:{ss}</T>
          <T size={14} color={C.greenPale}>Not saved</T>
        </View>
        {helper ? (
          <View style={[st.wrap, { paddingHorizontal: 24, marginTop: 14 }]}>
            {CALLER_SAYS.slice(0, 2).map((t) => <Pill key={t} label={t} selected={false} tone="onGreen" onPress={() => say(t)} />)}
          </View>
        ) : null}
        <View style={[st.actions, { bottom: kb ? kb + 12 : insets.bottom + 20 }]}>
          <Button
            label={helper ? 'Got it, end the call' : 'Sorted, end the call'}
            kind="white"
            onPress={async () => {
              if (helper && !said.some((s) => s.from === 'caller' && s.text === 'Thank you!')) await say('Thank you!');
              await end();
              router.back();
            }}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[st.green, st.top, { paddingTop: insets.top + 12 }]}>
        <Rings />
        <View style={st.head}>
          <T size={20} color="#fff">socialcall</T>
          <BackButton close style={{ backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.6)' }} />
        </View>
        <View style={st.center}><Megaphone size={36} color={C.green} /></View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 200 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
        <T size={30} weight="light" style={{ textAlign: 'center', lineHeight: 36 }}>Ask the people around you.</T>
        <T size={14} color={C.green} style={{ textAlign: 'center', marginTop: 6 }}>Strangers never see your name. Gone in 30 minutes.</T>
        <T size={17} weight="medium" style={{ marginTop: 24, marginBottom: 10 }}>What do you need?</T>
        <View style={st.wrap}>
          {CALL_ITEMS.map((i) => <Pill key={i.k} label={i.label} selected={item === i.k} onPress={() => setItem(i.k)} />)}
        </View>
        <T size={17} weight="medium" style={{ marginTop: 22, marginBottom: 10 }}>Where, roughly?</T>
        <TextInput
          value={where}
          onChangeText={setWhere}
          maxLength={80}
          placeholder="e.g. Ground floor, by the lifts"
          placeholderTextColor={C.sub}
          style={st.input}
        />
        <T size={17} weight="medium" style={{ marginTop: 22, marginBottom: 10 }}>Who hears it?</T>
        <View style={st.wrap}>
          <Pill label="Circle, then nearby" selected={to === 'nearby'} onPress={() => setAudience('nearby')} />
          <Pill label="Circle only" selected={to === 'circle'} onPress={() => setAudience('circle')} />
        </View>
        {circleOnly ? <T size={14} color={C.sub} style={{ marginTop: 8 }}>Painkillers are only asked of your circle.</T> : null}
        {!canNearby && !circleOnly ? <T size={14} color={C.sub} style={{ marginTop: 8 }}>Turn on location to reach people nearby.</T> : null}
        {atPlace ? <T size={14} color={C.sub} style={{ marginTop: 14 }}>From {atPlace}</T> : null}
        {error ? <Notice text={error} /> : null}
      </ScrollView>
      <View style={[st.actions, { bottom: kb ? kb + 12 : insets.bottom + 20 }]}>
        <Button label="Send a call" onPress={onSend} busy={busy} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  bubble: { backgroundColor: '#fff', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, overflow: 'hidden' },
  green: { flex: 1, backgroundColor: C.green, overflow: 'hidden' },
  top: { flex: 0, flexShrink: 0, height: 230, minHeight: 230, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  center: { alignSelf: 'center', marginTop: 24, width: 100, height: 100, borderRadius: 50, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  waiting: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  said: { marginTop: 18, marginHorizontal: 24, gap: 8 },
  timer: { marginTop: 22, marginHorizontal: 24, borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between' },
  input: { height: 48, borderRadius: 24, borderWidth: 1, borderColor: C.border, paddingHorizontal: 16, fontFamily: F.regular, fontSize: 15, color: C.ink },
  actions: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', gap: 10 },
});
