import { router } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Splash } from '@/components/Splash';
import { useMe } from '@/lib/me';

// Every launch opens with the mosaic animation. First-time users then see the
// welcome screen; returning users go straight home.
export default function Start() {
  const { me, ready } = useMe();
  const state = useRef({ me, ready });
  state.current = { me, ready };

  const onDone = useCallback(() => {
    const go = () => {
      const { me: m, ready: r } = state.current;
      if (!r || !m) return setTimeout(go, 100);
      router.replace(m.welcomed ? '/home' : '/welcome');
    };
    go();
  }, []);

  return <Splash onDone={onDone} />;
}
