import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useHere } from './hooks';
import { DEMO_FRIENDS, useMe } from './me';
import { supabase } from './supabase';

// Calls are never written to the database. They live in Realtime presence on
// private channels that only signed-in users can join:
// - a call exists only while the caller's app holds it, and 30 minutes at most;
// - your circle sees it at once, with your first name;
// - people in the same ~5 km square see it after two minutes, without a name,
//   and only if you allowed nearby and your phone knows where it is;
// - painkillers are only asked of your circle;
// - the first helper to answer gets it; everyone else sees "someone's on it";
// - caller and helper share a place, a short "where", a three-digit handoff
//   number and preset messages. No chat, no names for strangers, no ratings.

export type CallItem = 'pad' | 'tampon' | 'painkiller' | 'tissues' | 'chocolate' | 'gum' | 'other';
export const CALL_ITEMS: { k: CallItem; label: string; word: string; circleOnly?: boolean }[] = [
  { k: 'pad', label: 'Pad', word: 'a pad' },
  { k: 'tampon', label: 'Tampon', word: 'a tampon' },
  { k: 'painkiller', label: 'Painkiller', word: 'a painkiller', circleOnly: true },
  { k: 'tissues', label: 'Tissues', word: 'tissues' },
  { k: 'chocolate', label: 'Chocolate', word: 'some chocolate' },
  { k: 'gum', label: 'Gum', word: 'gum' },
  { k: 'other', label: 'A hand', word: 'a hand' },
];
export const wordOf = (k: CallItem) => CALL_ITEMS.find((i) => i.k === k)?.word ?? '';

export type Call = {
  id: string;
  item: CallItem;
  audience: 'circle' | 'nearby';
  placeName: string;
  where: string;
  handoff: string;
  from: string;
  createdAt: number;
  expiresAt: number;
  covered: boolean;
  fromCircle?: boolean;
};
export type Helper = { id: string; name: string; at: number };
// Chats live on the phones in the circle, never on our server. A message is
// sent over the circle's Realtime channel and only reaches friends whose app
// is open; each phone keeps its own copy.
export type Msg = { id: string; from: string; text: string; at: number; mine?: boolean };
export type Spot = { lat: number; lng: number };
const CHAT_KEY = 'socialcall.chats.v1';
const DEMO_REPLIES = ['On my way!', 'I have some in my bag', 'Where are you exactly?', 'Haha yes', 'Give me 5 minutes', 'Sorted, thanks!'];
const demoThreads = (): Record<string, Msg[]> => {
  const t = Date.now();
  return {
    group: [
      { id: 'g1', from: 'Maya', text: 'Anyone in the WGB today?', at: t - 3600e3 },
      { id: 'g2', from: 'Priya', text: 'Yes, 2nd floor until 6', at: t - 3500e3 },
      { id: 'g3', from: 'Sofia', text: 'The library ran out of tampons again btw', at: t - 1800e3 },
      { id: 'g4', from: 'Amara', text: 'Left a review, hopefully they restock', at: t - 1700e3 },
    ],
    'dm:Maya': [
      { id: 'm1', from: 'Maya', text: 'Thanks for earlier!!', at: t - 7200e3 },
      { id: 'm2', from: 'me', text: 'Anytime', at: t - 7100e3, mine: true },
    ],
  };
};

// Someone nearby who chose to show themselves: an approximate spot, no name.
export type Person = { id: string; lat: number; lng: number; demo?: boolean };
// Demo walk for the film: Maya from the Ray Dolby Centre to the William Gates Building.
export const RAY_DOLBY: Spot = { lat: 52.20945, lng: 0.09205 };
export const WGB: Spot = { lat: 52.21105, lng: 0.09165 };
const UL_TEA: Spot = { lat: 52.20485, lng: 0.10805 };
const SIDGWICK: Spot = { lat: 52.2026, lng: 0.1065 };
// Demo calls: where the helper waits, and where the person asking starts.
const demoRoute = (id: string) => (id === 'demo-maya' ? { from: RAY_DOLBY, to: WGB } : { from: SIDGWICK, to: UL_TEA });
export type Said = { from: 'caller' | 'helper'; text: string; at: number };

export const CALLER_SAYS = ['On my way to you', 'Thank you!', 'Sorted already, thanks'];
export const HELPER_SAYS = ['I’m here, by the entrance', 'Take your time', 'Can’t make it after all'];
export const RELEASE = 'Can’t make it after all';

const TTL_MS = 30 * 60 * 1000;
export const CIRCLE_FIRST_MS = 2 * 60 * 1000;
const cell = (lat: number, lng: number) => `${Math.floor(lat / 0.05)}_${Math.floor(lng / 0.05)}`;
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const CLIENT = newId(); // this app run; not stored
const JITTER = { lat: (Math.random() - 0.5) * 0.0008, lng: (Math.random() - 0.5) * 0.0012 };

type Ctx = {
  signedIn: boolean;
  canNearby: boolean;
  incoming: Call[];
  mine: Call | null;
  helper: Helper | null;
  helping: { call: Call; confirmed: boolean; lost: 'ended' | 'taken' | null } | null;
  said: Said[];
  answered: Record<string, boolean>;
  send: (c: { item: CallItem; audience: 'circle' | 'nearby'; placeName: string; where: string }) => Promise<void>;
  end: () => Promise<void>;
  answer: (c: Call) => Promise<void>;
  say: (text: string) => Promise<void>;
  stopHelping: () => void;
  people: Person[];
  threads: Record<string, Msg[]>;
  sendChat: (thread: string, text: string) => void;
  friendSpots: Record<string, Spot>;
  // Where the helper is waiting: they stay put, the person who asked walks over.
  meet: Spot | null;
  // For the helper: where the person who asked is now, as they walk over,
  // and where I'm waiting.
  walker: Spot | null;
  waitAt: Spot;
};
const CallsContext = createContext<Ctx | null>(null);

function presenceCalls(ch: RealtimeChannel | null): Call[] {
  if (!ch) return [];
  return Object.values(ch.presenceState<{ call?: Call }>())
    .flat()
    .map((p) => p.call)
    .filter((c): c is Call => !!c);
}

// Demo mode (Settings): calls that look real on screen but never leave the
// phone, so the app can be filmed without a second person.
const isDemo = (id: string) => id.startsWith('demo-');
const DEMO_CALLS: Omit<Call, 'createdAt' | 'expiresAt'>[] = [
  { id: 'demo-maya', item: 'pad', audience: 'circle', placeName: 'William Gates Building', where: '2nd floor, by the lifts', handoff: '417', from: 'Maya', covered: false, fromCircle: true },
  { id: 'demo-near', item: 'tissues', audience: 'nearby', placeName: 'Cambridge University Library', where: 'Tea room entrance', handoff: '238', from: '', covered: false, fromCircle: false },
];

export function CallsProvider({ children }: { children: ReactNode }) {
  const { me, session, bump } = useMe();
  const { here, real } = useHere({ ask: false });
  const demo = !!me?.demo;
  const signedIn = !!session || demo;
  const circleCode = signedIn ? (me?.circle ?? '') : '';
  const area = signedIn && real ? cell(here.lat, here.lng) : '';
  const circleCh = useRef<RealtimeChannel | null>(null);
  const nearbyCh = useRef<RealtimeChannel | null>(null);
  const [tick, setTick] = useState(0);
  const [mine, setMine] = useState<Call | null>(null);
  const [helper, setHelper] = useState<Helper | null>(null);
  const [helping, setHelping] = useState<Ctx['helping']>(null);
  const [said, setSaid] = useState<Said[]>([]);
  const [answered, setAnswered] = useState<Record<string, boolean>>({});
  const [demoIncoming, setDemoIncoming] = useState<Call[]>([]);
  const [demoPeople, setDemoPeople] = useState<Person[]>([]);
  const [threads, setThreads] = useState<Record<string, Msg[]>>({});
  const [realFriendSpots, setRealFriendSpots] = useState<Record<string, Spot>>({});
  const [meet, setMeet] = useState<Spot | null>(null);
  const [walker, setWalker] = useState<Spot | null>(null);
  const nameRef = useRef(me?.name ?? '');
  nameRef.current = me?.name ?? '';
  const hereRef = useRef(here);
  hereRef.current = here;

  // Chats are kept on this phone.
  useEffect(() => {
    AsyncStorage.getItem(CHAT_KEY).then((raw) => setThreads(raw ? JSON.parse(raw) : {}));
  }, []);
  const saveThreads = (fn: (t: Record<string, Msg[]>) => Record<string, Msg[]>) =>
    setThreads((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(CHAT_KEY, JSON.stringify(next));
      return next;
    });
  const addMsg = (thread: string, m: Msg) => saveThreads((t) => ({ ...t, [thread]: [...(t[thread] ?? []), m].slice(-200) }));
  // My approximate spot, shared only if I switched on "Show me nearby":
  // rounded to about 100 m plus a fixed offset for this app run.
  const spot = useMemo(() => {
    if (!signedIn || !real || !me?.showMe || demo) return null;
    const r = (v: number) => Math.round(v * 1000) / 1000;
    return { lat: r(here.lat) + JITTER.lat, lng: r(here.lng) + JITTER.lng };
  }, [signedIn, real, me?.showMe, demo, here.lat, here.lng]);
  const spotRef = useRef(spot);
  spotRef.current = spot;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const live = useRef({ mine, helper, helping });
  live.current = { mine, helper, helping };

  const channelFor = (c: Pick<Call, 'fromCircle' | 'audience'>, asCaller: boolean) =>
    asCaller ? null : c.fromCircle ? circleCh.current : nearbyCh.current;

  // Nearby presence carries an open call (without a name) and/or my spot.
  const nearbyPayload = (call: Call | null) => {
    const out: { call?: Call; spot?: { lat: number; lng: number } } = {};
    if (call && call.audience === 'nearby') out.call = { ...call, from: '' };
    if (spotRef.current) out.spot = spotRef.current;
    return out;
  };
  const track = useCallback(async (call: Call | null) => {
    await circleCh.current?.track({ name: nameRef.current, ...(spotRef.current ? { spot: spotRef.current } : {}), ...(call ? { call } : {}) });
    const near = nearbyPayload(call);
    if (Object.keys(near).length) await nearbyCh.current?.track(near);
    else await nearbyCh.current?.untrack();
  }, []);

  const broadcastAll = useCallback(async (event: string, payload: object) => {
    await Promise.all([
      circleCh.current?.send({ type: 'broadcast', event, payload }),
      nearbyCh.current?.send({ type: 'broadcast', event, payload }),
    ]);
  }, []);

  const join = useCallback(
    (name: string) => {
      const ch = supabase.channel(name, { config: { private: true, presence: { key: CLIENT } } });
      ch.on('presence', { event: 'sync' }, () => setTick((t) => t + 1));
      // Someone offers to help with my call. The first one gets it.
      ch.on('broadcast', { event: 'answer' }, async ({ payload }) => {
        const { mine: m, helper: h } = live.current;
        if (!m || payload?.callId !== m.id) return;
        if (h) return; // already covered; the latecomer learns from 'accepted'
        const next = { ...m, covered: true };
        setHelper({ id: payload.helperId, name: payload.name || 'Someone nearby', at: Date.now() });
        setMine(next);
        await track(next);
        await broadcastAll('accepted', { callId: m.id, helperId: payload.helperId });
      });
      ch.on('broadcast', { event: 'accepted' }, ({ payload }) => {
        const { helping: hp } = live.current;
        if (!hp || hp.call.id !== payload?.callId) return;
        setHelping({ ...hp, confirmed: payload.helperId === CLIENT, lost: payload.helperId === CLIENT ? null : 'taken' });
      });
      ch.on('broadcast', { event: 'release' }, async ({ payload }) => {
        const { mine: m, helper: h } = live.current;
        if (!m || payload?.callId !== m.id || payload.helperId !== h?.id) return;
        const next = { ...m, covered: false };
        setHelper(null);
        setMine(next);
        await track(next);
      });
      ch.on('broadcast', { event: 'say' }, ({ payload }) => {
        const { mine: m, helping: hp, helper: h } = live.current;
        const toMe =
          (m && payload?.callId === m.id && payload.from === 'helper' && payload.helperId === h?.id) ||
          (hp && payload?.callId === hp.call.id && payload.from === 'caller' && payload.helperId === CLIENT);
        if (toMe) setSaid((s) => [...s, { from: payload.from, text: String(payload.text).slice(0, 80), at: Date.now() }]);
      });
      ch.on('broadcast', { event: 'chat' }, ({ payload }) => {
        if (!payload || payload.client === CLIENT || !name.startsWith('circle:')) return;
        const text = String(payload.text ?? '').slice(0, 500);
        const from = String(payload.from ?? 'A friend').slice(0, 24);
        if (payload.to === 'group') addMsg('group', { id: payload.id, from, text, at: Date.now() });
        else if (payload.to && payload.to === nameRef.current) addMsg(`dm:${from}`, { id: payload.id, from, text, at: Date.now() });
      });
      ch.on('broadcast', { event: 'walk' }, ({ payload }) => {
        const hp = live.current.helping;
        if (hp && payload?.callId === hp.call.id && payload.spot) setWalker(payload.spot);
      });
      ch.on('broadcast', { event: 'meet' }, ({ payload }) => {
        const { mine: m, helper: h } = live.current;
        if (m && payload?.callId === m.id && payload.helperId === h?.id && payload.spot) setMeet(payload.spot);
      });
      ch.subscribe(async (status) => {
        const m = live.current.mine;
        if (status !== 'SUBSCRIBED') return;
        if (name.startsWith('circle:')) {
          await ch.track({ name: nameRef.current, ...(spotRef.current ? { spot: spotRef.current } : {}), ...(m ? { call: m } : {}) });
        } else {
          const near = nearbyPayload(m);
          if (Object.keys(near).length) await ch.track(near);
        }
      });
      return ch;
    },
    [track, broadcastAll],
  );

  useEffect(() => {
    if (!circleCode) return;
    const ch = join(`circle:${circleCode}`);
    circleCh.current = ch;
    return () => {
      supabase.removeChannel(ch);
      circleCh.current = null;
    };
  }, [circleCode, join]);

  useEffect(() => {
    if (!area) return;
    const ch = join(`nearby:${area}`);
    nearbyCh.current = ch;
    return () => {
      supabase.removeChannel(ch);
      nearbyCh.current = null;
    };
  }, [area, join]);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 10000);
    return () => clearInterval(t);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-share when the spot changes
  useEffect(() => {
    if (!nearbyCh.current || isDemo(live.current.mine?.id ?? '')) return;
    const near = nearbyPayload(live.current.mine);
    if (Object.keys(near).length) nearbyCh.current.track(near).catch(() => {});
    else nearbyCh.current.untrack().catch(() => {});
  }, [spot?.lat, spot?.lng]);

  // Demo mode: a few people around you who drift a little, as if walking.
  useEffect(() => {
    if (!demo) return setDemoPeople([]);
    const seed = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + 0.4;
      const d = 0.0018 + (i % 3) * 0.0016;
      return { id: `demo-p${i}`, lat: here.lat + Math.sin(a) * d, lng: here.lng + Math.cos(a) * d * 1.6, demo: true };
    });
    setDemoPeople(seed);
    const t = setInterval(() => {
      setDemoPeople((ps) => ps.map((p) => ({ ...p, lat: p.lat + (Math.random() - 0.5) * 0.0003, lng: p.lng + (Math.random() - 0.5) * 0.0005 })));
    }, 4000);
    return () => clearInterval(t);
  }, [demo, here.lat, here.lng]);

  useEffect(() => {
    if (!demo) return setDemoIncoming([]);
    const stamp = (c: (typeof DEMO_CALLS)[number]) => ({ ...c, createdAt: Date.now(), expiresAt: Date.now() + TTL_MS });
    const a = setTimeout(() => setDemoIncoming([stamp(DEMO_CALLS[0])]), 5000);
    const b = setTimeout(() => setDemoIncoming((l) => [...l, stamp(DEMO_CALLS[1])]), 25000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [demo]);

  const end = useCallback(async () => {
    clearTimers();
    setMeet(null);
    setMine(null);
    setHelper(null);
    setSaid([]);
    await track(null);
  }, [track]);

  useEffect(() => {
    if (!mine) return;
    const t = setTimeout(end, Math.max(0, mine.expiresAt - Date.now()));
    return () => clearTimeout(t);
  }, [mine, end]);

  // Signing out ends any call you are part of.
  useEffect(() => {
    if (signedIn) return;
    setMine(null);
    setHelper(null);
    setHelping(null);
    setSaid([]);
  }, [signedIn]);

  const send = useCallback<Ctx['send']>(
    async ({ item, audience, placeName, where }) => {
      if (!signedIn) throw new Error('Sign in to send a call');
      const circleOnly = CALL_ITEMS.find((i) => i.k === item)?.circleOnly;
      const to = circleOnly || !area ? 'circle' : audience;
      const now = Date.now();
      const call: Call = {
        id: newId(),
        item,
        audience: to,
        placeName: placeName.slice(0, 80),
        where: where.trim().slice(0, 80),
        handoff: String(100 + Math.floor(Math.random() * 900)),
        from: me?.name ?? '',
        createdAt: now,
        expiresAt: now + TTL_MS,
        covered: false,
      };
      setHelper(null);
      setMeet(null);
      setSaid([]);
      setMine(call);
      bump('calls');
      if (demo) {
        // A friend answers, then sends the preset messages.
        call.id = `demo-${call.id}`;
        setMine({ ...call });
        later(3500, () => {
          setHelper({ id: 'demo-priya', name: 'Priya', at: Date.now() });
          setMeet({ lat: hereRef.current.lat + 0.0016, lng: hereRef.current.lng - 0.0019 });
          setMine((m) => (m ? { ...m, covered: true } : m));
        });
        later(6500, () => setSaid((x) => [...x, { from: 'helper', text: HELPER_SAYS[0], at: Date.now() }]));
        later(14000, () => setSaid((x) => [...x, { from: 'helper', text: HELPER_SAYS[1], at: Date.now() }]));
        return;
      }
      await track(call);
    },
    [signedIn, area, me?.name, track, demo, bump],
  );

  const answer = useCallback<Ctx['answer']>(
    async (c) => {
      if (isDemo(c.id)) {
        setSaid([]);
        setHelping({ call: c, confirmed: false, lost: null });
        setAnswered((a) => ({ ...a, [c.id]: true }));
        later(1200, () => {
          setHelping((h) => (h && h.call.id === c.id ? { ...h, confirmed: true } : h));
          bump('helped');
        });
        later(4000, () => setSaid((x) => [...x, { from: 'caller', text: CALLER_SAYS[0], at: Date.now() }]));
        // Maya walks over in about 50 seconds, a little faster than life.
        const { from, to } = demoRoute(c.id);
        setWalker(from);
        const steps = 25;
        for (let i = 1; i <= steps; i++) {
          later(1500 + i * 2000, () => {
            const t = i / steps;
            const wob = Math.sin(t * Math.PI) * 0.00025;
            setWalker({ lat: from.lat + (to.lat - from.lat) * t, lng: from.lng + (to.lng - from.lng) * t + wob });
          });
        }
        later(1500 + steps * 2000 + 800, () => setSaid((x) => [...x, { from: 'caller', text: 'I can see you!', at: Date.now() }]));
        return;
      }
      const ch = channelFor(c, false);
      if (!ch) return;
      setSaid([]);
      setHelping({ call: c, confirmed: false, lost: null });
      setAnswered((a) => ({ ...a, [c.id]: true }));
      await ch.send({ type: 'broadcast', event: 'answer', payload: { callId: c.id, helperId: CLIENT, name: c.fromCircle ? me?.name || 'A friend' : '' } });
      later(1500, () => bump('helped'));
    },
    [me?.name, bump],
  );

  const say = useCallback<Ctx['say']>(
    async (text) => {
      const { mine: m, helper: h, helping: hp } = live.current;
      const demoCall = (m && isDemo(m.id)) || (hp && isDemo(hp.call.id));
      if (demoCall) {
        setSaid((x) => [...x, { from: m && h ? 'caller' : 'helper', text, at: Date.now() }]);
        if (hp && text === RELEASE) {
          setHelping(null);
          setSaid([]);
        }
        return;
      }
      if (m && h) {
        await broadcastAll('say', { callId: m.id, from: 'caller', helperId: h.id, text });
        setSaid((s) => [...s, { from: 'caller', text, at: Date.now() }]);
      } else if (hp) {
        const ch = channelFor(hp.call, false);
        await ch?.send({ type: 'broadcast', event: 'say', payload: { callId: hp.call.id, from: 'helper', helperId: CLIENT, text } });
        setSaid((s) => [...s, { from: 'helper', text, at: Date.now() }]);
        if (text === RELEASE) {
          await ch?.send({ type: 'broadcast', event: 'release', payload: { callId: hp.call.id, helperId: CLIENT } });
          setHelping(null);
          setSaid([]);
        }
      }
    },
    [broadcastAll],
  );

  const stopHelping = useCallback(() => {
    clearTimers();
    setHelping(null);
    setWalker(null);
    setSaid([]);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick re-reads presence
  const incoming = useMemo(() => {
    const now = Date.now();
    const seen = new Set<string>();
    const fromCircle = presenceCalls(circleCh.current).map((c) => ({ ...c, fromCircle: true }));
    const fromNearby = presenceCalls(nearbyCh.current)
      .filter((c) => now - c.createdAt >= CIRCLE_FIRST_MS)
      .map((c) => ({ ...c, fromCircle: false, from: '' }));
    return [...demoIncoming, ...fromCircle, ...fromNearby].filter((c) => {
      if (c.id === mine?.id || c.expiresAt <= now || seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [tick, mine?.id, demoIncoming]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick re-reads presence
  useEffect(() => {
    const state = circleCh.current?.presenceState<{ name?: string; spot?: Spot }>() ?? {};
    const out: Record<string, Spot> = {};
    for (const [key, metas] of Object.entries(state)) {
      if (key === CLIENT) continue;
      const m = metas.find((x) => x.spot && x.name);
      if (m) out[m.name!] = m.spot!;
    }
    setRealFriendSpots(out);
  }, [tick]);

  const friendSpots = useMemo<Record<string, Spot>>(() => {
    if (!demo) return realFriendSpots;
    const out: Record<string, Spot> = {};
    (me?.friends.length ? me.friends : DEMO_FRIENDS).forEach((f, i) => {
      const a = i * 1.7 + 0.5;
      const d = 0.0025 + (i % 3) * 0.0022;
      out[f] = { lat: here.lat + Math.sin(a) * d, lng: here.lng + Math.cos(a) * d * 1.6 };
    });
    return { ...out, ...realFriendSpots };
  }, [demo, realFriendSpots, me?.friends, here.lat, here.lng]);

  const sendChat = useCallback(
    (thread: string, text: string) => {
      const t = text.trim().slice(0, 500);
      if (!t) return;
      const id = newId();
      addMsg(thread, { id, from: 'me', text: t, at: Date.now(), mine: true });
      const to = thread === 'group' ? 'group' : thread.slice(3);
      circleCh.current?.send({ type: 'broadcast', event: 'chat', payload: { id, client: CLIENT, from: nameRef.current || 'A friend', to, text: t } }).catch(() => {});
      if (demo) {
        const who = thread === 'group' ? (me?.friends.length ? me.friends : DEMO_FRIENDS)[Math.floor(Math.random() * 3)] : to;
        later(1800 + Math.random() * 1500, () =>
          addMsg(thread, { id: newId(), from: who, text: DEMO_REPLIES[Math.floor(Math.random() * DEMO_REPLIES.length)], at: Date.now() }),
        );
      }
    },
    [demo, me?.friends],
  );

  // Demo mode starts with a couple of conversations.
  useEffect(() => {
    if (demo) saveThreads((t) => (Object.keys(t).length ? t : demoThreads()));
  }, [demo]);

  // Helping someone: share where I'm waiting with the person who asked, only
  // for this call. I stay put; they come to me.
  // biome-ignore lint/correctness/useExhaustiveDependencies: share on confirm and when I move
  useEffect(() => {
    if (!helping?.confirmed || helping.lost || isDemo(helping.call.id) || !real) return;
    const ch = helping.call.fromCircle ? circleCh.current : nearbyCh.current;
    const r = (v: number) => Math.round(v * 5000) / 5000; // about 20 m
    ch?.send({ type: 'broadcast', event: 'meet', payload: { callId: helping.call.id, helperId: CLIENT, spot: { lat: r(here.lat), lng: r(here.lng) } } }).catch(() => {});
  }, [helping?.confirmed, helping?.lost, here.lat, here.lng]);

  // I asked and someone is waiting for me: share roughly where I am, for this
  // call only, so they can see me coming. About 20 m, never stored.
  // biome-ignore lint/correctness/useExhaustiveDependencies: share as I move
  useEffect(() => {
    if (!mine || !helper || isDemo(mine.id) || !real) return;
    const r = (v: number) => Math.round(v * 5000) / 5000;
    broadcastAll('walk', { callId: mine.id, spot: { lat: r(here.lat), lng: r(here.lng) } }).catch(() => {});
  }, [mine?.id, helper?.id, here.lat, here.lng]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick re-reads presence
  const people = useMemo<Person[]>(() => {
    const state = nearbyCh.current?.presenceState<{ spot?: { lat: number; lng: number } }>() ?? {};
    const real = Object.entries(state)
      .filter(([key]) => key !== CLIENT)
      .flatMap(([key, metas]) => metas.filter((m) => m.spot).slice(0, 1).map((m) => ({ id: key, lat: m.spot!.lat, lng: m.spot!.lng })));
    return [...demoPeople, ...real];
  }, [tick, demoPeople]);

  // A helper whose call vanished (caller closed the app, cancelled, or it expired).
  useEffect(() => {
    if (!helping || helping.lost || isDemo(helping.call.id)) return;
    const still = presenceCalls(helping.call.fromCircle ? circleCh.current : nearbyCh.current).some((c) => c.id === helping.call.id);
    if (!still) setHelping({ ...helping, lost: 'ended' });
  }, [tick, helping]);

  const value = useMemo(
    () => ({ signedIn, canNearby: !!area, incoming, mine, helper, helping, said, answered, send, end, answer, say, stopHelping, people, threads, sendChat, friendSpots, meet, walker, waitAt: helping && isDemo(helping.call.id) ? demoRoute(helping.call.id).to : here }),
    [signedIn, area, incoming, mine, helper, helping, said, answered, send, end, answer, say, stopHelping, people, threads, sendChat, friendSpots, meet, walker, here],
  );
  return <CallsContext.Provider value={value}>{children}</CallsContext.Provider>;
}

export function useCalls() {
  const c = useContext(CallsContext);
  if (!c) throw new Error('useCalls outside CallsProvider');
  return c;
}
