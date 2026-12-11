import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Megaphone, Rings } from '@/components/CallArt';
import { BackButton, Button, Initials, Pill, T } from '@/components/ui';
import { HELPER_SAYS, RELEASE, useCalls, wordOf } from '@/lib/calls';
import { MeetMap } from '@/components/MeetMap';
import { C, distanceM, metres } from '@/lib/theme';

// The helper's side of a call. A stranger sees only the item, the place, a short
// "where" and a three-digit handoff number. No name, no chat, no rating.
export default function Help() {
  const insets = useSafeAreaInsets();
  const { helping, said, say, stopHelping, walker, waitAt } = useCalls();
  const close = () => {
    stopHelping();
    router.back();
  };

  if (!helping) {
    return (
      <View style={[st.green, { paddingTop: insets.top + 16, paddingHorizontal: 24 }]}>
        <Rings />
        <BackButton close style={{ alignSelf: 'flex-end', backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.6)' }} />
        <T size={30} weight="light" color="#fff" style={{ marginTop: 140 }}>Nothing to bring right now.</T>
      </View>
    );
  }

  const { call, confirmed, lost } = helping;
  const who = call.fromCircle ? call.from || 'A friend' : 'Someone nearby';

  if (lost) {
    return (
      <View style={[st.green, { paddingTop: insets.top + 16, paddingHorizontal: 24 }]}>
        <Rings />
        <T size={30} weight="light" color="#fff" style={{ marginTop: 160, lineHeight: 36 }}>
          {lost === 'taken' ? 'Someone else got there first.' : 'The call has ended.'}
        </T>
        <T size={16} weight="light" color={C.greenPale} style={{ marginTop: 8 }}>
          {lost === 'taken' ? 'Thanks for answering. You don’t need to go.' : 'They may have found what they needed. You don’t need to go.'}
        </T>
        <View style={[st.actions, { bottom: insets.bottom + 20 }]}>
          <Button label="OK" kind="white" onPress={close} style={{ flex: 1 }} />
        </View>
      </View>
    );
  }

  return (
    <View style={[st.green, { paddingTop: insets.top + 16 }]}>
      <Rings />
      <T size={15} color={C.greenPale} style={{ textAlign: 'center' }}>{confirmed ? 'You’re bringing it' : 'Checking nobody beat you to it…'}</T>
      {confirmed && walker ? (
        <View style={{ marginHorizontal: 20, marginTop: 14 }}>
          <MeetMap me={waitAt} them={walker} name={call.fromCircle ? who : '?'} height={250} />
        </View>
      ) : (
        <View style={{ alignItems: 'center', marginTop: 50 }}>
          {call.fromCircle ? <Initials name={who} size={110} /> : <View style={st.waiting}><Megaphone size={44} color={C.green} /></View>}
        </View>
      )}
      <T size={32} weight="light" color="#fff" style={{ textAlign: 'center', marginTop: confirmed && walker ? 16 : 28, lineHeight: 38, paddingHorizontal: 20 }}>
        {confirmed && walker
          ? distanceM(waitAt, walker) < 25
            ? `${call.fromCircle ? who : 'They'} ${call.fromCircle ? 'is' : 'are'} here`
            : `${call.fromCircle ? who : 'They'} ${call.fromCircle ? 'is' : 'are'} ${metres(distanceM(waitAt, walker))} away`
          : `${who} needs ${wordOf(call.item)}`}
      </T>
      <T size={17} weight="light" color={C.greenPale} style={{ textAlign: 'center', marginTop: 6, paddingHorizontal: 24 }}>
        {confirmed
          ? walker && distanceM(waitAt, walker) < 25
            ? `Say the handoff number: ${call.handoff}`
            : walker
              ? `About ${Math.max(1, Math.round(distanceM(waitAt, walker) / 80))} min · stay where you are`
              : 'Stay where you are. They’re coming to you.'
          : [call.placeName, call.where].filter(Boolean).join(' · ') || 'Nearby'}
      </T>
      <View style={st.timer}>
        <T size={16} color="#fff">Handoff number</T>
        <T size={22} color="#fff" style={{ letterSpacing: 4 }}>{call.handoff}</T>
      </View>
      {!walker ? <T size={16} color={C.greenPale} style={{ marginHorizontal: 24, marginTop: 10 }}>Your spot is shared with them for this call only. If you’re inside a toilet, step out to the corridor.</T> : null}
      {said.length ? (
        <View style={st.said}>
          {said.slice(-3).map((s) => (
            <T key={s.at} size={16} color={C.ink} style={[st.bubble, { alignSelf: s.from === 'helper' ? 'flex-end' : 'flex-start' }]}>
              {s.from === 'helper' ? 'You' : call.fromCircle ? who : 'Them'}: {s.text}
            </T>
          ))}
        </View>
      ) : null}
      <View style={[st.wrap, { paddingHorizontal: 24, marginTop: 14 }]}>
        {HELPER_SAYS.filter((t) => t !== RELEASE).map((t) => <Pill key={t} label={t} selected={false} tone="onGreen" onPress={() => say(t)} />)}
      </View>
      <View style={[st.actions, { bottom: insets.bottom + 20 }]}>
        <Button label="Done" kind="white" onPress={close} style={{ flex: 1 }} />
        <Button
          label="Can’t make it"
          kind="ghost"
          onPress={async () => {
            await say(RELEASE);
            router.back();
          }}

        />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  bubble: { backgroundColor: '#fff', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, overflow: 'hidden' },
  green: { flex: 1, backgroundColor: C.green, overflow: 'hidden' },
  waiting: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  said: { marginTop: 14, marginHorizontal: 24, gap: 8 },
  timer: { marginTop: 26, marginHorizontal: 24, borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', gap: 10 },
});
