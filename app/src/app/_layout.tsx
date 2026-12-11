import { Outfit_300Light, Outfit_400Regular, Outfit_500Medium, useFonts } from '@expo-google-fonts/outfit';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useWindowDimensions, View } from 'react-native';
import { T } from '@/components/ui';
import { SpinningWheel } from '@/components/Wheel';
import { CallsProvider } from '@/lib/calls';
import { MeProvider } from '@/lib/me';
import { C } from '@/lib/theme';

export default function RootLayout() {
  const [loaded] = useFonts({ Outfit_300Light, Outfit_400Regular, Outfit_500Medium });
  const { width } = useWindowDimensions();
  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  // On tablets and computers the app keeps a phone-like reading width in the
  // middle; very wide screens get a quiet side panel saying what the app is.
  const wide = width >= 700;
  const side = width >= 1100;
  return (
    <MeProvider>
      <CallsProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', backgroundColor: wide ? '#E4EBE2' : C.bg }}>
      {side ? (
        <View style={{ width: 320, marginRight: 48, justifyContent: 'center' }}>
          <SpinningWheel size={72} />
          <T size={34} weight="light" style={{ marginTop: 20 }}>socialcall</T>
          <T size={18} weight="light" color={C.sub} style={{ marginTop: 8, lineHeight: 26 }}>Better public spaces, from the ground up.</T>
          <T size={14} color={C.sub} style={{ marginTop: 24, lineHeight: 21 }}>
            Anonymous reviews that show institutions what their buildings provide, and calls to the people around you. No health data, and no name on any post.
          </T>
        </View>
      ) : null}
      <View style={{ flex: 1, maxWidth: wide ? 560 : undefined, overflow: 'hidden', backgroundColor: C.bg, ...(wide ? { marginVertical: 24, borderRadius: 36, borderWidth: 1, borderColor: C.border } : null) }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }}>
        <Stack.Screen name="report/[id]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="me" options={{ animation: 'slide_from_left' }} />
        <Stack.Screen name="help" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="call" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="friend/[name]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="place/new" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right' }} />
      </Stack>
      </View>
      </View>
      </CallsProvider>
    </MeProvider>
  );
}
