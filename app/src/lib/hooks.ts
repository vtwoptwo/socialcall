import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { Keyboard, Platform } from 'react-native';

// West Cambridge, used when location is off or refused.
export const FALLBACK = { lat: 52.2053, lng: 0.1062 };

// Development only: the ?demo=1 link can switch off the location prompt so a
// test device opens straight onto the screens.
export const devFlags = { noLocationPrompt: false };

// Location is read on the phone and used only to sort places by distance.
export function useHere({ ask = true }: { ask?: boolean } = {}) {
  const [here, setHere] = useState<{ lat: number; lng: number }>(FALLBACK);
  const [real, setReal] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (__DEV__ && /[?&]nolocation=1\b/.test((await Linking.getInitialURL()) ?? '')) devFlags.noLocationPrompt = true;
        const { status } = ask && !devFlags.noLocationPrompt ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (alive) {
          setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setReal(true);
        }
      } catch {
        // stay on the fallback
      }
    })();
    return () => {
      alive = false;
    };
  }, [ask]);
  return { here, real };
}

// Load on focus, optionally poll while the screen is open.
export function useLoad<T>(load: () => Promise<T>, deps: unknown[], pollMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const run = useCallback(() => {
    loadRef
      .current()
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: deps are the caller's
  useFocusEffect(
    useCallback(() => {
      run();
      if (!pollMs) return;
      const t = setInterval(run, pollMs);
      return () => clearInterval(t);
    }, [run, pollMs, ...deps]),
  );
  return { data, error, reload: run };
}

// The keyboard's height while it is open (0 when closed), so bottom buttons
// can sit just above it instead of jumping or hiding behind it.
export function useKeyboardHeight() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setH(e.endCoordinates.height));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setH(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return h;
}
