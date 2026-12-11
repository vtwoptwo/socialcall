import { router } from 'expo-router';
import { useState } from 'react';
import {Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Notice, Pill, Press, T } from '@/components/ui';
import { SpinningWheel } from '@/components/Wheel';
import { useMe } from '@/lib/me';
import { supabase } from '@/lib/supabase';
import { useKeyboardHeight } from '@/lib/hooks';
import { C, F } from '@/lib/theme';

// Email and password, through Supabase Auth. Only University of Cambridge
// addresses (@cam.ac.uk, including department and college subdomains) can make
// an account, and the address must be confirmed before you can post or call.
// The database enforces the same rule; this screen just says it early.
const CAM = /^[^@\s]+@([a-z0-9-]+\.)*cam\.ac\.uk$/i;
export default function Auth() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { me, update } = useMe();
  const [mode, setMode] = useState<'create' | 'signin'>('create');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(me?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const done = () => {
    update({ welcomed: true });
    router.replace('/home');
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    setUnconfirmed(false);
    try {
      if (mode === 'create') {
        const { data, error: e } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim(), circle: me?.circle } },
        });
        if (e) throw e;
        if (name.trim()) update({ name: name.trim() });
        if (data.session) return done();
        setInfo(`We sent a link to ${email.trim()}. Open it to confirm your Cambridge email, then sign in here.`);
        setMode('signin');
      } else {
        const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (e && /not confirmed/i.test(e.message)) {
          setUnconfirmed(true);
          throw new Error('Confirm your email first: open the link we sent you.');
        }
        if (e) throw e;
        done();
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    const { error: e } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    if (e) setError(e.message);
    else setInfo(`Sent again to ${email.trim()}.`);
  };

  const camOk = CAM.test(email.trim());
  const valid = camOk && password.length >= 6;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 40, paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
        <View style={{ alignItems: 'center' }}>
          <SpinningWheel size={64} />
          <T size={32} weight="light" style={{ marginTop: 16, textAlign: 'center' }}>
            {mode === 'create' ? 'Create an account' : 'Welcome back'}
          </T>
          <T size={15} color={C.sub} style={{ textAlign: 'center', marginTop: 6 }}>
            For University of Cambridge members. Use your @cam.ac.uk email; we send a link to confirm it. Nothing you post is linked to your account.
          </T>
        </View>

        <View style={st.switch}>
          <Pill label="Create account" selected={mode === 'create'} onPress={() => setMode('create')} />
          <Pill label="Sign in" selected={mode === 'signin'} onPress={() => setMode('signin')} />
        </View>

        <T size={14} color={C.sub} style={st.label}>Cambridge email</T>
        <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="crsid@cam.ac.uk" placeholderTextColor="#8A968D" style={st.input} />
        {email.includes('@') && !camOk ? <T size={13} color={C.orange} style={{ marginTop: 6 }}>Only @cam.ac.uk addresses can make an account.</T> : null}
        <T size={14} color={C.sub} style={st.label}>Password</T>
        <TextInput accessibilityLabel="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'create' ? 'new-password' : 'current-password'} textContentType={mode === 'create' ? 'newPassword' : 'password'} placeholder="At least 6 characters" placeholderTextColor="#8A968D" style={st.input} />
        {mode === 'create' ? (
          <>
            <T size={14} color={C.sub} style={st.label}>First name, shown only to your circle</T>
            <TextInput accessibilityLabel="First name" value={name} onChangeText={setName} placeholder="Optional" placeholderTextColor="#8A968D" style={st.input} />
          </>
        ) : null}

        {info ? <View style={st.info}><T size={14} color={C.green}>{info}</T></View> : null}
        {error ? <Notice text={error} /> : null}
        {unconfirmed ? (
          <Press accessibilityRole="button" onPress={resend} hitSlop={8} style={{ marginTop: 10 }}>
            <T size={14} color={C.green}>Send the confirmation link again</T>
          </Press>
        ) : null}

        <Button label={mode === 'create' ? 'Create account' : 'Sign in'} onPress={submit} disabled={!valid} busy={busy} style={{ marginTop: 24 }} />
        <Press accessibilityRole="button" onPress={done} style={st.skip} hitSlop={8}>
          <T size={15} color={C.green}>Continue without an account</T>
        </Press>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  switch: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 24 },
  label: { marginTop: 18, marginBottom: 6 },
  input: { height: 52, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: '#fff', paddingHorizontal: 14, fontFamily: F.regular, fontSize: 16, color: C.ink },
  info: { borderRadius: 16, backgroundColor: C.greenPale, padding: 12, marginTop: 14 },
  skip: { alignSelf: 'center', marginTop: 18, padding: 6 },
});
