import { router } from 'expo-router';
import { useState } from 'react';
import {ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusCard } from '@/components/StatusCard';
import { BackButton, Button, Press, T } from '@/components/ui';
import { api } from '@/lib/api';
import { DEMO_FRIENDS, DEMO_STATS, useMe } from '@/lib/me';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

// You: the status card and settings. Opened from your avatar, top left.
export default function MeScreen() {
  const insets = useSafeAreaInsets();
  const { me, session, update } = useMe();
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!me) return null;
  const stats = me.demo ? { reviews: Math.max(me.stats.reviews, DEMO_STATS.reviews), posts: Math.max(me.stats.posts, DEMO_STATS.posts), helped: Math.max(me.stats.helped, DEMO_STATS.helped), calls: Math.max(me.stats.calls, DEMO_STATS.calls) } : me.stats;

  const setDemo = (on: boolean) => {
    update(on ? { demo: true, name: me.name || 'Vera', friends: me.friends.length ? me.friends : DEMO_FRIENDS } : { demo: false });
  };

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
      <View style={st.head}>
        <BackButton />
        <T size={17} weight="medium">You</T>
        <View style={{ width: 44 }} />
      </View>

      <View style={{ marginTop: 12 }}>
        <StatusCard name={me.name} stats={stats} />
      </View>

      <T size={22} weight="medium" style={st.section}>Settings</T>

      <View style={st.group}>
        <T size={14} color={C.sub}>Your first name, shown only to your circle</T>
        <TextInput accessibilityLabel="Your first name" value={me.name} onChangeText={(name) => update({ name: name.slice(0, 24) })} placeholder="Optional" placeholderTextColor="#8A968D" style={st.input} />
      </View>

      <View style={st.group}>
        <T size={14} color={C.sub}>Account</T>
        {session ? (
          <>
            <T size={16} lines={1}>{session.user.email}</T>
            <Button label="Sign out" kind="outline" onPress={() => supabase.auth.signOut()} style={{ height: 48, marginTop: 6 }} />
            {confirmDelete ? (
              <View style={{ gap: 8, marginTop: 6 }}>
                <T size={14} color={C.sub}>This deletes your email and password from SocialCall. It can't be undone. Your reviews and posts stay, because they were never linked to your account.</T>
                <View style={st.row}>
                  <Button label="Delete my account" kind="dark" onPress={() => api.deleteAccount().catch(() => {})} style={{ flex: 1, height: 48, backgroundColor: C.orange }} />
                  <Button label="Keep it" kind="outline" onPress={() => setConfirmDelete(false)} style={{ height: 48 }} />
                </View>
              </View>
            ) : (
              <Press accessibilityRole="button" onPress={() => setConfirmDelete(true)} hitSlop={8} style={{ marginTop: 8 }}>
                <T size={14} color={C.orange}>Delete my account</T>
              </Press>
            )}
          </>
        ) : (
          <>
            <T size={16}>Not signed in. Sign in with your Cambridge email to review, post and call.</T>
            <Button label="Sign in" kind="outline" onPress={() => router.push('/auth')} style={{ height: 48, marginTop: 6 }} />
          </>
        )}
      </View>

      <Press accessibilityRole="switch" accessibilityState={{ checked: me.demo }} onPress={() => setDemo(!me.demo)} style={[st.group, st.row]}>
        <View style={{ flex: 1 }}>
          <T size={16}>Demo mode</T>
          <T size={13} color={C.sub}>Sample friends and pretend calls for filming and presentations. Nothing is sent.</T>
        </View>
        <Switch value={me.demo} onValueChange={setDemo} trackColor={{ true: C.green, false: C.border }} />
      </Press>

      <T size={13} color={C.sub} style={{ marginTop: 18 }}>
        SocialCall never asks about your cycle or your health. Your name, friends and card stay on this phone; your reviews and posts are anonymous.
      </T>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { marginTop: 30, marginBottom: 4 },
  group: { marginTop: 12, borderRadius: 22, backgroundColor: C.card, padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { height: 50, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg, paddingHorizontal: 14, fontFamily: F.regular, fontSize: 16, color: C.ink },
});
