import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Initials, Press, T } from '@/components/ui';
import { useCalls } from '@/lib/calls';
import { useKeyboardHeight } from '@/lib/hooks';
import { useMe } from '@/lib/me';
import { C, F } from '@/lib/theme';

// A chat with the circle ("group") or one friend ("dm:Name"). Messages go
// straight to friends' phones and are kept only on the phones.
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const thread = decodeURIComponent(id);
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { me } = useMe();
  const { threads, sendChat } = useCalls();
  const msgs = threads[thread] ?? [];
  const [text, setText] = useState('');
  const scroll = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);
  const isGroup = thread === 'group';
  const title = isGroup ? 'Your circle' : thread.slice(3);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(t);
  }, [msgs.length, kb]);

  const send = () => {
    if (!text.trim()) return;
    sendChat(thread, text);
    setText('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[st.head, { paddingTop: insets.top + 6 }]}>
        <BackButton />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T size={19} weight="medium">{title}</T>
          <T size={13} color={C.sub}>{isGroup ? `${me?.friends.length ?? 0} friends` : 'Only on your phones'}</T>
        </View>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView ref={scroll as never} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 10 }} keyboardDismissMode="interactive">
        {msgs.length === 0 ? <T size={16} color={C.sub} style={{ textAlign: 'center', marginTop: 40 }}>Say hi. Messages stay on your phones.</T> : null}
        {msgs.map((m) => (
          <View key={m.id} style={[st.line, m.mine && { justifyContent: 'flex-end' }]}>
            {!m.mine ? <Initials name={m.from} size={32} /> : null}
            <View style={[st.bubble, m.mine ? st.mine : st.theirs]}>
              {isGroup && !m.mine ? <T size={13} color={C.green} weight="medium">{m.from}</T> : null}
              <T size={17} color={m.mine ? '#fff' : C.ink}>{m.text}</T>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[st.bar, { paddingBottom: kb ? kb + 8 : insets.bottom + 10 }]}>
        <TextInput
          testID="chat-input"
          accessibilityLabel="Message"
          value={text}
          onChangeText={setText}
          placeholder="Message"
          placeholderTextColor="#8A968D"
          style={st.input}
          multiline
          maxLength={500}
        />
        <Press testID="send" accessibilityRole="button" accessibilityLabel="Send" onPress={send} style={[st.send, !text.trim() && { opacity: 0.4 }]}>
          <T size={20} color="#fff">↑</T>
        </Press>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  bubble: { maxWidth: '78%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9 },
  mine: { backgroundColor: C.green, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: C.card, borderBottomLeftRadius: 6 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: C.card, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontFamily: F.regular, fontSize: 17, color: C.ink },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.dark, alignItems: 'center', justifyContent: 'center' },
});
