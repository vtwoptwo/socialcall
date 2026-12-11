import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { demoMode } from './api';
import { devFlags } from './hooks';
import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

// What the app knows about the person: a first name the circle sees, the
// circle code and friends' names. It is kept on the phone. With an account,
// the name and circle code also sit in the account's own metadata so they
// follow you to a new phone. None of it is ever sent with a report.
export type Stats = { reviews: number; posts: number; helped: number; calls: number };
export type Me = {
  name: string;
  circle: string;
  friends: string[];
  welcomed: boolean;
  // What you have done, counted on this phone only. Never sent anywhere, so
  // nothing you post can be traced back to it. It feeds the status card.
  stats: Stats;
  // Demo mode: sample friends and simulated calls, for filming and
  // presentations. Nothing it shows is real or sent.
  demo: boolean;
  // Show me to people nearby on their map: an approximate spot (about 100 m),
  // only while the app is open, never stored.
  showMe: boolean;
};
const NO_STATS: Stats = { reviews: 0, posts: 0, helped: 0, calls: 0 };
export const DEMO_FRIENDS = ['Maya', 'Priya', 'Sofia', 'Amara', 'Lena', 'Jo', 'Noor', 'Elena'];
export const DEMO_STATS: Stats = { reviews: 14, posts: 6, helped: 5, calls: 2 };

const KEY = 'socialcall.me.v2';
const newCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
};

type Ctx = {
  me: Me | null;
  session: Session | null;
  ready: boolean;
  update: (p: Partial<Me>) => void;
  bump: (k: keyof Stats) => void;
};
const MeContext = createContext<Ctx>({ me: null, session: null, ready: false, update: () => {}, bump: () => {} });

export function MeProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  // The API reads this to keep demo-mode writes on the phone.
  demoMode.on = !!me?.demo;
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<Me>) : {};
      const loaded: Me = { name: '', circle: newCode(), friends: [], welcomed: false, demo: false, showMe: false, ...saved, stats: { ...NO_STATS, ...saved.stats } };
      // Development only: opening the app with ?demo=1 skips the welcome and
      // turns on demo mode, for testing and for setting up a filming phone.
      if (__DEV__) {
        const url = (await Linking.getInitialURL()) ?? '';
        if (/[?&]nolocation=1\b/.test(url)) devFlags.noLocationPrompt = true;
        // ?reset=1 clears the places and reviews added in demo mode on this phone.
        if (/[?&]reset=1\b/.test(url)) await AsyncStorage.removeItem('socialcall.demo.v1');
        if (/[?&]demo=1\b/.test(url)) {
          Object.assign(loaded, { welcomed: true, demo: true, name: loaded.name || 'Vera', friends: loaded.friends.length ? loaded.friends : DEMO_FRIENDS });
        }
      }
      setMe(loaded);
      const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      setSession(data.session);
      setReady(true);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // On sign-in, take the name and circle from the account if it has them.
  useEffect(() => {
    const meta = session?.user.user_metadata as { name?: string; circle?: string } | undefined;
    if (!meta) return;
    setMe((prev) => {
      if (!prev) return prev;
      const next = { ...prev, name: meta.name ?? prev.name, circle: meta.circle ?? prev.circle };
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = useCallback((p: Partial<Me>) => {
    setMe((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...p };
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      if (sessionRef.current && (p.name !== undefined || p.circle !== undefined)) {
        supabase.auth.updateUser({ data: { name: next.name, circle: next.circle } }).catch(() => {});
      }
      return next;
    });
  }, []);

  const bump = useCallback((k: keyof Stats) => {
    setMe((prev) => {
      if (!prev) return prev;
      const next = { ...prev, stats: { ...prev.stats, [k]: prev.stats[k] + 1 } };
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return <MeContext.Provider value={{ me, session, ready, update, bump }}>{children}</MeContext.Provider>;
}

export const useMe = () => useContext(MeContext);
