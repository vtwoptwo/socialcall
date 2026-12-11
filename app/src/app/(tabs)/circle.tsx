import { CallFab } from '@/components/CallFab';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {Animated, Easing, ScrollView, Share, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Initials, Press, T } from '@/components/ui';
import { useCalls } from '@/lib/calls';
import { useMe } from '@/lib/me';
import { C, F, TAB_TOP } from '@/lib/theme';

// A circle is a shared code, not an account. Everyone who uses the same code
// hears each other's calls. Friends' names are kept on this phone only.
// The screen is drawn like AirDrop: you in the middle, waves going out, and
// your circle around you.

function Wave({ delay, size }: { delay: number; size: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const run = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 3600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    run.start();
    return () => run.stop();
  }, [v, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        st.wave,
        { width: size, height: size, borderRadius: size / 2, marginLeft: -size / 2, marginTop: -size / 2 },
        { opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] },
      ]}
    />
  );
}

function Friend({ name, x, y, i, onRemove }: { name: string; x: number; y: number; i: number; onRemove: () => void }) {
  const pop = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, delay: 120 * i, friction: 6, tension: 80, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 2200 + i * 170, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 2200 + i * 170, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    ).start();
  }, [pop, bob, i]);
  return (
    <Animated.View
      style={[
        st.friend,
        { left: x - 36, top: y - 40 },
        { opacity: pop, transform: [{ scale: pop }, { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [-3, 3] }) }] },
      ]}
    >
      <Press accessibilityRole="button" accessibilityLabel={`${name}. Tap to see where they are, long press to remove`} onLongPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); setAsk(true); }} onPress={() => (ask ? setAsk(false) : router.push(`/friend/${encodeURIComponent(name)}`))} style={{ alignItems: 'center' }}>
        <View style={st.ring}><Initials name={name} size={52} /></View>
        <T size={13} weight="medium" lines={1}>{name}</T>
      </Press>
      {ask ? (
        <Press accessibilityRole="button" onPress={onRemove} style={st.remove}><T size={12} color="#fff">Remove</T></Press>
      ) : null}
    </Animated.View>
  );
}

export default function Circle() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { me, update } = useMe();
  const { threads } = useCalls();
  const [friend, setFriend] = useState('');
  const [code, setCode] = useState('');
  if (!me) return null;

  const W = Math.min(width, 560) - 40;
  const H = 340;
  const cx = W / 2;
  const cy = H / 2;
  // Friends sit on two orbits, alternating, so names never overlap.
  const spots = me.friends.slice(0, 10).map((f, i, all) => {
    const inner = i % 2 === 0;
    const n = Math.ceil(all.length / 2) || 1;
    const k = Math.floor(i / 2);
    const a = -Math.PI / 2 + (2 * Math.PI * k) / n + (inner ? 0 : Math.PI / n);
    const r = inner ? 98 : 148;
    return { f, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * Math.min(r, H / 2 - 44) };
  });

  const addFriend = () => {
    const n = friend.trim();
    if (n && !me.friends.includes(n)) update({ friends: [...me.friends, n].slice(0, 10) });
    setFriend('');
  };
  const join = () => {
    const c = code.trim().toUpperCase();
    if (c.length >= 4) update({ circle: c });
    setCode('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + TAB_TOP + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 96 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
      <T size={34} weight="light">Your circle</T>
      <T size={16} color={C.sub} style={{ marginTop: 4, lineHeight: 23 }}>
        {me.friends.length ? `${me.friends.length} ${me.friends.length === 1 ? 'person hears' : 'people hear'} your calls first.` : 'The people who hear your calls first. Share your code to add them.'}
      </T>

      <View style={[st.radar, { width: W, height: H }]}>
        {[0, 1200, 2400].map((d) => <Wave key={d} delay={d} size={W * 0.95} />)}
        <View style={[st.orbit, { width: 196, height: 196, borderRadius: 98, left: cx - 98, top: cy - 98 }]} />
        <View style={[st.orbit, { width: 296, height: 296, borderRadius: 148, left: cx - 148, top: cy - 148 }]} />
        <View style={[st.me, { left: cx - 44, top: cy - 44 }]}>
          <Initials name={me.name || 'You'} size={80} />
        </View>
        {spots.map((s, i) => (
          <Friend key={s.f} name={s.f} x={s.x} y={s.y} i={i} onRemove={() => update({ friends: me.friends.filter((x) => x !== s.f) })} />
        ))}
      </View>

      <T size={22} weight="medium" style={{ marginTop: 6, marginBottom: 6 }}>Chats</T>
      {[{ id: 'group', name: 'Your circle' }, ...me.friends.map((f) => ({ id: `dm:${f}`, name: f }))].map((c) => {
        const last = (threads[c.id] ?? []).at(-1);
        if (c.id !== 'group' && !last) return null;
        return (
          <Press key={c.id} accessibilityRole="button" onPress={() => router.push(`/chat/${encodeURIComponent(c.id)}`)} style={st.chat}>
            {c.id === 'group' ? <View style={st.groupIcon}><T size={20} color="#fff">{me.friends.length}</T></View> : <Initials name={c.name} size={48} />}
            <View style={{ flex: 1, minWidth: 0 }}>
              <T size={18} weight="medium">{c.name}</T>
              <T size={15} color={C.sub} lines={1}>{last ? `${last.mine ? 'You' : last.from}: ${last.text}` : 'Start the conversation'}</T>
            </View>
          </Press>
        );
      })}
      <T size={14} color={C.sub} style={{ marginTop: 6 }}>Tap a friend above to message them or see how far away they are.</T>

      <View style={[st.code, { marginTop: 22 }]}>
        <T size={13} color="#E3F0E8" style={{ letterSpacing: 1.5 }}>CIRCLE CODE</T>
        <T size={44} weight="light" color="#fff" style={{ letterSpacing: 6, lineHeight: 52 }}>{me.circle}</T>
        <Button label="Share the code" kind="white" onPress={() => Share.share({ message: `Join my SocialCall circle with the code ${me.circle}` })} style={{ marginTop: 10, height: 50 }} />
      </View>

      <T size={15} color={C.sub} style={st.label}>Add a friend's name (kept on this phone)</T>
      <View style={st.add}>
        <TextInput accessibilityLabel="Friend's name" value={friend} onChangeText={setFriend} onSubmitEditing={addFriend} placeholder="Name" placeholderTextColor="#8A968D" style={[st.input, { flex: 1 }]} />
        <Button label="Add" kind="outline" onPress={addFriend} style={{ height: 52 }} />
      </View>

      <T size={15} color={C.sub} style={st.label}>Join a friend's circle instead</T>
      <View style={st.add}>
        <TextInput accessibilityLabel="Circle code" value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="Code" placeholderTextColor="#8A968D" style={[st.input, { flex: 1 }]} />
        <Button label="Join" kind="outline" onPress={join} style={{ height: 52 }} />
      </View>
    </ScrollView>
    <CallFab />
    </View>
  );
}

const st = StyleSheet.create({
  chat: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70, borderBottomWidth: 1, borderBottomColor: C.line },
  groupIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  radar: { alignSelf: 'center', marginTop: 8 },
  wave: { position: 'absolute', left: '50%', top: '50%', borderWidth: 2, borderColor: C.green, backgroundColor: 'rgba(47,107,78,0.05)' },
  orbit: { position: 'absolute', borderWidth: 1, borderColor: C.line },
  me: { position: 'absolute', width: 88, height: 88, borderRadius: 44, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', shadowColor: C.green, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  friend: { position: 'absolute', width: 72, alignItems: 'center' },
  ring: { borderRadius: 30, padding: 2, backgroundColor: '#fff', marginBottom: 2 },
  remove: { marginTop: 4, paddingHorizontal: 10, height: 26, borderRadius: 13, backgroundColor: C.orange, justifyContent: 'center' },
  code: { marginTop: 8, borderRadius: 28, backgroundColor: C.green, padding: 20 },
  label: { marginTop: 24, marginBottom: 8 },
  input: { height: 52, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: '#fff', paddingHorizontal: 14, fontFamily: F.regular, fontSize: 16, color: C.ink },
  add: { flexDirection: 'row', gap: 10, alignItems: 'center' },
});
