import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {Animated, type NativeScrollEvent, type NativeSyntheticEvent, PanResponder, ScrollView, StyleSheet, Switch, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PersonDot } from '@/components/PersonDot';
import { PlacesMap } from '@/components/PlacesMap';
import { Button, Initials, Notice, Pill, Press, T } from '@/components/ui';
import { Megaphone } from '@/components/CallArt';
import { StatusWheel } from '@/components/Wheel';
import { api, type PlaceSummary } from '@/lib/api';
import { CALL_ITEMS, type CallItem, useCalls, wordOf } from '@/lib/calls';
import { useHere, useKeyboardHeight, useLoad } from '@/lib/hooks';
import { useMe } from '@/lib/me';
import { C, distanceM, F, ITEM_SHORT, metres, TAB_BAR, TAB_TOP } from '@/lib/theme';

// Everything happens from the map. The sheet at the bottom swipes between
// three panels: the places around you, a call, and the people nearby.
const PANELS = ['Places', 'Call', 'People'] as const;
const SHEET = 0.5;

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { height, width: winW } = useWindowDimensions();
  const kb = useKeyboardHeight();
  const { here, real } = useHere();
  const { me, update } = useMe();
  const calls = useCalls();
  const all = useLoad(() => api.places(here), [here.lat, here.lng]);
  const [filter, setFilter] = useState<'all' | 'here' | 'missing'>('all');
  const [q, setQ] = useState('');
  const [found, setFound] = useState<PlaceSummary[] | null>(null);
  const { panel } = useLocalSearchParams<{ panel?: string }>();
  const [page, setPage] = useState(0);
  const [w, setW] = useState(Math.min(winW, 560));
  const pager = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null);

  // Call composer.
  const [item, setItem] = useState<CallItem>('pad');
  const [where, setWhere] = useState('');
  const [audience, setAudience] = useState<'circle' | 'nearby'>('nearby');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!q.trim()) return setFound(null);
    const t = setTimeout(() => api.search(q, here).then(setFound).catch(() => setFound([])), 350);
    return () => clearTimeout(t);
  }, [q, here]);

  const list = useMemo(() => {
    const base = found ?? all.data ?? [];
    return filter === 'all' ? base : base.filter((p) => p.status === filter);
  }, [found, all.data, filter]);
  const nearest = (all.data ?? [])[0];
  const atPlace = nearest && (nearest.distance ?? 9999) < 300 ? nearest.name : '';
  const circleOnly = !!CALL_ITEMS.find((i) => i.k === item)?.circleOnly;
  const to = circleOnly || !calls.canNearby ? 'circle' : audience;

  // /map?panel=call or ?panel=people opens that panel.
  useEffect(() => {
    const i = panel === 'call' ? 1 : panel === 'people' ? 2 : panel === 'places' ? 0 : -1;
    if (i < 0) return;
    setPage(i);
    const t = setTimeout(() => pager.current?.scrollTo({ x: i * w, animated: false }), 50);
    return () => clearTimeout(t);
  }, [panel, w]);

  const go = (i: number) => {
    setPage(i);
    pager.current?.scrollTo({ x: i * w, animated: true });
    Haptics.selectionAsync().catch(() => {});
  };
  const onSwipe = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / w);
    if (i !== page) {
      setPage(i);
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const sendCall = async () => {
    setBusy(true);
    setError(null);
    try {
      await calls.send({ item, audience: to, placeName: atPlace, where });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setWhere('');
      router.push('/call');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const sheetH = Math.round(height * (page === 1 && !calls.mine ? 0.72 : SHEET));
  // The iOS tab bar floats over the bottom of the screen; keep content clear of it.
  const barH = insets.bottom + TAB_BAR;
  const shown = me?.demo || me?.showMe;

  // The sheet drags down to a peek (just its tabs) and back up; tapping the
  // map toggles it.
  const peek = barH + 76;
  const closedY = Math.max(0, sheetH - peek);
  const [open, setOpen] = useState(true);
  const y = useRef(new Animated.Value(0)).current;
  const openRef = useRef(open);
  openRef.current = open;
  const closedRef = useRef(closedY);
  closedRef.current = closedY;
  const snap = (toOpen: boolean) => {
    setOpen(toOpen);
    Animated.spring(y, { toValue: toOpen ? 0 : closedRef.current, useNativeDriver: true, damping: 22, stiffness: 220, mass: 0.9 }).start();
    Haptics.selectionAsync().catch(() => {});
  };
  // Keep the closed position right when the sheet height changes.
  useEffect(() => {
    if (!open) y.setValue(closedY);
  }, [closedY, open, y]);
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        const base = openRef.current ? 0 : closedRef.current;
        y.setValue(Math.min(closedRef.current, Math.max(0, base + g.dy)));
      },
      onPanResponderRelease: (_, g) => {
        const base = openRef.current ? 0 : closedRef.current;
        const at = base + g.dy;
        const toOpen = g.vy < -0.4 ? true : g.vy > 0.4 ? false : at < closedRef.current / 2;
        snap(toOpen);
      },
    }),
  ).current;
  useEffect(() => {
    if (kb && !open) snap(true);
    // biome-ignore lint/correctness/useExhaustiveDependencies: open on keyboard only
  }, [kb]);

  const friends = Object.entries(calls.friendSpots).map(([name, p]) => ({ name, ...p }));
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 3200);
    return () => clearTimeout(t);
  }, [note]);

  return (
    <View style={{ flex: 1, backgroundColor: C.map }}>
      <View style={StyleSheet.absoluteFill}>
        <PlacesMap
          places={list}
          center={here}
          onPick={(p) => router.push(`/place/${p.id}`)}
          people={calls.people}
          friends={friends}
          onFriend={(n) => router.push(`/friend/${encodeURIComponent(n)}`)}
          onPerson={() => setNote('Someone nearby who could help. People outside your circle stay anonymous.')}
          onMapPress={() => snap(!open)}
          showsUser={real}
          bottomInset={(open ? sheetH : peek) - 24}
        />
      </View>

      <View style={[st.search, { top: insets.top + TAB_TOP + 10 }]}>
        <TextInput accessibilityLabel="Search places" clearButtonMode="while-editing" returnKeyType="search" autoCorrect={false} value={q} onChangeText={setQ} placeholder="Search a place" placeholderTextColor="#8A968D" style={[st.input, { flex: 1 }]} />
        <Press testID="add-place" accessibilityRole="button" accessibilityLabel="Add a place" onPress={() => router.push('/place/new')} style={st.plus}>
          <T size={28} weight="light" color={C.ink} style={{ marginTop: -2 }}>+</T>
        </Press>
      </View>
      {note ? (
        <View style={[st.note, { top: insets.top + TAB_TOP + 72 }]}>
          <T size={15} color="#fff">{note}</T>
        </View>
      ) : null}

      <Animated.View style={[st.sheet, { height: kb ? Math.max(sheetH, kb + 260) : sheetH, transform: [{ translateY: y }] }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Press accessibilityRole="button" accessibilityLabel="Call for something" onPress={() => router.push('/call')} style={st.fab}>
          <Megaphone size={22} color="#fff" />
          <T size={17} weight="medium" color="#fff">Call</T>
        </Press>
        <View {...pan.panHandlers}>
        <Press accessibilityRole="button" accessibilityLabel={open ? 'Close the sheet' : 'Open the sheet'} onPress={() => snap(!open)} style={{ paddingTop: 8, paddingBottom: 4 }}>
          <View style={st.grab} />
        </Press>
        <View style={st.tabs}>
          {PANELS.map((label, i) => (
            <Press key={label} accessibilityRole="tab" accessibilityState={{ selected: page === i }} onPress={() => { go(i); if (!open) snap(true); }} style={[st.tab, page === i && st.tabOn]}>
              <T size={16} weight={page === i ? 'medium' : 'regular'} color={page === i ? '#fff' : C.sub}>
                {label}
                {label === 'People' && calls.people.length ? ` · ${calls.people.length}` : ''}
                {label === 'Call' && calls.incoming.length ? ` · ${calls.incoming.length}` : ''}
              </T>
            </Press>
          ))}
        </View>
        </View>

        <Animated.View pointerEvents={open ? 'auto' : 'none'} style={{ flex: 1, opacity: y.interpolate({ inputRange: [0, Math.max(1, closedY)], outputRange: [1, 0], extrapolate: 'clamp' }) }}>
        <ScrollView
          ref={pager as never}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onSwipe}
          onScrollEndDrag={onSwipe}
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
        >
          {/* Places */}
          <ScrollView style={{ width: w }} contentContainerStyle={[st.panel, { paddingBottom: barH + 24 }]} keyboardShouldPersistTaps="handled">
            <View style={st.wrap}>
              <Pill label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
              <Pill label="Products here" selected={filter === 'here'} onPress={() => setFilter('here')} />
              <Pill label="Missing" tone="orange" selected={filter === 'missing'} onPress={() => setFilter('missing')} />
            </View>
            {all.error ? <Notice text={all.error} /> : null}
            {list.length === 0 ? <T size={16} color={C.sub} style={{ marginTop: 12 }}>No places match.</T> : null}
            {list.map((p) => (
              <Press key={p.id} accessibilityRole="button" onPress={() => router.push(`/place/${p.id}`)} style={st.row}>
                <StatusWheel status={p.status} size={40} bg={C.bg} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T size={18} weight="medium" lines={1}>{p.name}</T>
                  <T size={15} color={p.missing.length ? C.orange : C.sub} lines={1}>
                    {p.missing.length ? `${p.missing.map((i) => ITEM_SHORT[i]).join(', ')} missing` : [p.kind, metres(p.distance)].filter(Boolean).join(' · ')}
                  </T>
                </View>
                <T size={15} color={C.sub}>{metres(p.distance)}</T>
              </Press>
            ))}
          </ScrollView>

          {/* Call */}
          <ScrollView style={{ width: w }} contentContainerStyle={[st.panel, { paddingBottom: barH + (calls.mine ? 24 : 90) }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            {calls.mine ? (
              <Press accessibilityRole="button" onPress={() => router.push('/call')} style={st.live}>
                <T size={18} weight="medium" color="#fff" style={{ flex: 1 }}>
                  {calls.helper ? `${calls.helper.name} is bringing ${wordOf(calls.mine.item)}` : `Your call for ${wordOf(calls.mine.item)} is live`}
                </T>
                <T size={16} color="#E3F0E8">Open</T>
              </Press>
            ) : null}
            {calls.incoming.map((c) => (
              <View key={c.id} style={st.incoming}>
                <View style={{ flex: 1 }}>
                  <T size={18} weight="medium">{c.from ? `${c.from} needs ${wordOf(c.item)}` : `Someone needs ${wordOf(c.item)}`}</T>
                  <T size={14} color={C.sub} lines={1}>{[c.placeName || 'Nearby', c.where].filter(Boolean).join(' · ')}</T>
                </View>
                <Button
                  label={calls.answered[c.id] ? 'Open' : c.covered ? 'Covered' : 'I have it'}
                  kind={calls.answered[c.id] || c.covered ? 'light' : 'dark'}
                  disabled={c.covered && !calls.answered[c.id]}
                  onPress={async () => {
                    if (!calls.answered[c.id]) await calls.answer(c).catch(() => {});
                    router.push('/help');
                  }}
                  style={{ height: 44, paddingHorizontal: 16 }}
                />
              </View>
            ))}
            {!calls.mine ? (
              <>
                <T size={18} weight="medium" style={{ marginTop: calls.incoming.length ? 18 : 0, marginBottom: 10 }}>What do you need?</T>
                <View style={st.wrap}>
                  {CALL_ITEMS.map((i) => <Pill key={i.k} label={i.label} selected={item === i.k} onPress={() => setItem(i.k)} />)}
                </View>
                <TextInput value={where} onChangeText={setWhere} maxLength={80} placeholder={atPlace ? `Where in ${atPlace}?` : 'Where, roughly?'} placeholderTextColor="#8A968D" style={[st.field, { marginTop: 14 }]} />
                <View style={[st.wrap, { marginTop: 12 }]}>
                  <Pill label="Circle, then nearby" selected={to === 'nearby'} onPress={() => setAudience('nearby')} />
                  <Pill label="Circle only" selected={to === 'circle'} onPress={() => setAudience('circle')} />
                </View>
                {circleOnly ? <T size={14} color={C.sub} style={{ marginTop: 8 }}>Painkillers only go to your circle.</T> : null}
                {error ? <Notice text={error} /> : null}
                <T size={14} color={C.sub} style={{ marginTop: 14 }}>Strangers never see your name. Gone in 30 minutes.</T>
              </>
            ) : null}
          </ScrollView>

          {/* People */}
          <ScrollView style={{ width: w }} contentContainerStyle={[st.panel, { paddingBottom: barH + 24 }]}>
            <View style={st.peopleHead}>
              <View style={st.peopleDots}>
                {calls.people.slice(0, 5).map((p, i) => <View key={p.id} style={{ marginLeft: i ? -10 : 0 }}><PersonDot seed={i} /></View>)}
              </View>
              <View style={{ flex: 1 }}>
                <T size={30} weight="light">{calls.people.length}</T>
                <T size={16} color={C.sub}>{calls.people.length === 1 ? 'person nearby could help' : 'people nearby could help'}</T>
              </View>
            </View>
            <Press
              accessibilityRole="switch"
              accessibilityState={{ checked: !!me?.showMe }}
              onPress={() => update({ showMe: !me?.showMe })}
              style={st.toggle}
            >
              <View style={{ flex: 1 }}>
                <T size={17}>Show me nearby</T>
                <T size={14} color={C.sub}>{real ? 'Others see a dot within about 100 m, only while your app is open. Never saved.' : 'Turn on location first.'}</T>
              </View>
              <Switch value={!!me?.showMe} onValueChange={(v) => update({ showMe: v })} trackColor={{ true: C.green, false: C.border }} />
            </Press>
            {!calls.signedIn ? <T size={14} color={C.sub} style={{ marginTop: 10 }}>Sign in to see and be seen by people nearby.</T> : null}
            {me?.demo ? <T size={14} color={C.sub} style={{ marginTop: 10 }}>Demo mode: these people are simulated on this phone.</T> : null}
            {friends.length ? (
              <View style={{ marginTop: 18 }}>
                <T size={17} weight="medium" style={{ marginBottom: 4 }}>Your circle</T>
                {[...friends]
                  .sort((x, y) => distanceM(here, x) - distanceM(here, y))
                  .map((f) => (
                    <Press key={f.name} testID={`row-${f.name}`} accessibilityRole="button" onPress={() => router.push(`/friend/${encodeURIComponent(f.name)}` as never)} style={st.friendRow}>
                      <Initials name={f.name} size={40} />
                      <T size={17} style={{ flex: 1 }}>{f.name}</T>
                      <T size={15} color={C.sub}>{metres(distanceM(here, f))}</T>
                    </Press>
                  ))}
              </View>
            ) : null}
            {shown && !me?.demo && calls.signedIn ? <T size={14} color={C.green} style={{ marginTop: 10 }}>You're visible as a dot to people nearby.</T> : null}
          </ScrollView>
        </ScrollView>

        </Animated.View>
        {page === 1 && !calls.mine && open ? (
          <View style={[st.footer, { paddingBottom: kb ? kb + 8 : barH + 14 }]}>
            <Button
              label={calls.signedIn ? `Send a call for ${wordOf(item)}` : 'Sign in to call'}
              onPress={calls.signedIn ? sendCall : () => router.push('/auth')}
              busy={busy}
              style={{ flex: 1 }}
            />
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  friendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, borderBottomWidth: 1, borderBottomColor: C.line },
  search: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 10 },
  plus: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  note: { position: 'absolute', left: 16, right: 16, borderRadius: 18, backgroundColor: 'rgba(22,32,25,0.88)', padding: 14 },
  fab: { position: 'absolute', right: 16, top: -68, height: 52, paddingHorizontal: 20, gap: 8, flexDirection: 'row', borderRadius: 26, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  input: { height: 50, borderRadius: 25, backgroundColor: '#fff', paddingHorizontal: 20, fontFamily: F.regular, fontSize: 17, color: C.ink, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: C.bg, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 10 },
  grab: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.border },
  tabs: { flexDirection: 'row', gap: 6, marginHorizontal: 16, marginTop: 10, padding: 4, borderRadius: 22, backgroundColor: '#E4EBE2' },
  tab: { flex: 1, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.dark },
  panel: { padding: 20, paddingBottom: 30 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, borderBottomWidth: 1, borderBottomColor: C.line },
  field: { height: 52, borderRadius: 26, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, paddingHorizontal: 18, fontFamily: F.regular, fontSize: 17, color: C.ink },
  live: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 22, backgroundColor: C.green, padding: 16 },
  incoming: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 22, backgroundColor: C.card, padding: 14, marginTop: 10 },
  peopleHead: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  peopleDots: { flexDirection: 'row', minWidth: 60 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, borderRadius: 22, backgroundColor: C.card, padding: 16 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 20, paddingTop: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
});
