import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PhotoReel } from '@/components/PhotoReel';
import { Button, T } from '@/components/ui';
import { SpinningWheel } from '@/components/Wheel';
import { C, F } from '@/lib/theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={st.root}>
      <PhotoReel style={st.photo} />
      <LinearGradient colors={[C.bg, 'rgba(242,245,240,0)']} style={st.fadeTop} pointerEvents="none" />
      <LinearGradient colors={['rgba(47,107,78,0)', 'rgba(47,107,78,0.92)']} style={st.fadeBottom} pointerEvents="none" />
      <View style={[st.head, { paddingTop: insets.top + 80 }]}>
        <SpinningWheel size={76} />
        <T style={st.title}>
          social<T style={[st.title, { color: C.green }]}>call</T>
        </T>
        <T size={17} weight="light" color={C.sub} style={{ textAlign: 'center', marginTop: 4 }}>
          Better public spaces, from the ground up.
        </T>
      </View>
      <Button label="Get started" kind="white" onPress={() => router.replace('/auth')} style={[st.cta, { bottom: insets.bottom + 24 }]} />
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  photo: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '56%' },
  fadeTop: { position: 'absolute', left: 0, right: 0, top: '44%', height: 150 },
  fadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 240 },
  head: { alignItems: 'center', gap: 10 },
  title: { fontFamily: F.regular, fontSize: 58, lineHeight: 64, letterSpacing: -1.5, color: C.ink },
  cta: { position: 'absolute', left: 24, right: 24 },
});
