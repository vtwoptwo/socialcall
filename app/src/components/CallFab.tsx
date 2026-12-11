import { Press } from '@/components/ui';
import { router } from 'expo-router';
import {StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCalls } from '@/lib/calls';
import { C, TAB_BAR } from '@/lib/theme';
import { Megaphone } from './CallArt';
import { T } from './ui';

// The call button, on every main screen: one tap to "What do you need?".
// While a call of yours is live it shows a dot and opens that call.
export function CallFab() {
  const insets = useSafeAreaInsets();
  const { mine } = useCalls();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={mine ? 'Your call' : 'Call for something'}
      onPress={() => router.push('/call')}
      style={[st.fab, { bottom: insets.bottom + TAB_BAR + 14 }]}
    >
      <Megaphone size={22} color="#fff" />
      <T size={17} weight="medium" color="#fff">Call</T>
      {mine ? <T size={1} style={st.dot}> </T> : null}
    </Press>
  );
}

const st = StyleSheet.create({
  fab: { position: 'absolute', right: 18, height: 54, paddingHorizontal: 22, gap: 8, flexDirection: 'row', borderRadius: 27, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 6 },
  dot: { position: 'absolute', top: -3, right: -3, width: 14, height: 14, borderRadius: 7, backgroundColor: C.orange, borderWidth: 2, borderColor: '#fff', overflow: 'hidden' },
});
