import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { supabase } from './supabase';

// Posts carry no author. To let you delete your own, the phone keeps a random
// secret per post and the table keeps only its SHA-256 hash.
const MINE_KEY = 'socialcall.mine.v1';
type Mine = Record<string, string>; // `${kind}:${id}` -> secret
async function loadMine(): Promise<Mine> {
  return JSON.parse((await AsyncStorage.getItem(MINE_KEY)) ?? '{}');
}
async function newSecret() {
  const bytes = await Crypto.getRandomBytesAsync(24);
  const secret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, secret);
  return { secret, hash };
}
async function remember(kind: 'review' | 'reply', ids: number[], secret: string) {
  const mine = await loadMine();
  for (const id of ids) mine[`${kind}:${id}`] = secret;
  await AsyncStorage.setItem(MINE_KEY, JSON.stringify(mine));
}

export type Found = 'here' | 'missing';
export type Item = 'pads' | 'tampons' | 'bin' | 'lock';
export const ITEMS: Item[] = ['pads', 'tampons', 'bin', 'lock'];

export type PlaceSummary = {
  id: number;
  mapsPlaceId: string | null;
  name: string;
  kind: string;
  address: string;
  area: string;
  runBy: string;
  lat: number;
  lng: number;
  distance: number | null;
  status: 'here' | 'missing' | 'unknown';
  here: Item[];
  missing: Item[];
  lastReport: string | null;
};

export type OtherItem = { label: string; found: Found; day: string };
export type ItemState = { found: Found; day: string; reports: number; since: string };

export type Post = { id: number; body: string; day: string; sample: boolean; mine: boolean };

export type PlaceDetail = PlaceSummary & {
  imageUrl: string;
  photos: string[];
  others: OtherItem[];
  items: Partial<Record<Item, ItemState>>;
  notes: { id: number; note: string; day: string; sample: boolean; mine: boolean }[];
  thread: Post[];
  sample: boolean;
  googleReviewUrl: string | null;
};

type PlaceRow = {
  id: number;
  maps_place_id: string | null;
  name: string;
  kind: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  run_by: string;
  image_url: string;
};
type ReportRow = { place_id: number; item: Item; label?: string; found: Found; note: string; day: string; id: number; sample: boolean; photo_url?: string };
type At = { lat: number; lng: number } | null | undefined;

export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (x: number) => (x * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(h)));
}

// The latest report per item decides its state; `reports` counts the run of
// newest reports that agree with it, `since` is when that run started.
export function itemStates(rows: ReportRow[]): Partial<Record<Item, ItemState>> {
  const sorted = [...rows].sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id);
  const out: Partial<Record<Item, ItemState>> = {};
  for (const item of ITEMS) {
    const mine = sorted.filter((r) => r.item === item);
    if (!mine.length) continue;
    let run = 0;
    while (run < mine.length && mine[run].found === mine[0].found) run++;
    out[item] = { found: mine[0].found, day: mine[0].day, reports: run, since: mine[run - 1].day };
  }
  return out;
}

// The latest review of each "something else" item, newest first.
export function otherStates(rows: ReportRow[]): OtherItem[] {
  const seen = new Map<string, OtherItem>();
  for (const r of [...rows].sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id)) {
    if ((r.item as string) !== 'other' || !r.label) continue;
    const k = r.label.trim().toLowerCase();
    if (!seen.has(k)) seen.set(k, { label: r.label.trim(), found: r.found, day: r.day });
  }
  return [...seen.values()].slice(0, 8);
}

function summarise(p: PlaceRow, rows: ReportRow[], at: At): PlaceSummary {
  const items = itemStates(rows);
  const here = ITEMS.filter((i) => items[i]?.found === 'here');
  const missing = ITEMS.filter((i) => items[i]?.found === 'missing');
  const last = rows.reduce<string | null>((m, r) => (!m || r.day > m ? r.day : m), null);
  return {
    id: p.id,
    mapsPlaceId: p.maps_place_id,
    name: p.name,
    kind: p.kind,
    address: p.address,
    area: p.area,
    runBy: p.run_by,
    lat: p.lat,
    lng: p.lng,
    distance: at ? distanceM(at, p) : null,
    status: missing.length ? 'missing' : here.length ? 'here' : 'unknown',
    here,
    missing,
    lastReport: last,
  };
}

function check<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

const REPORT_COLS = 'id, place_id, item, label, found, note, day, sample, photo_url';

async function withReports(places: PlaceRow[], at: At) {
  if (!places.length) return [];
  const reports = await reviewsFor(places.map((p) => p.id));
  const list = places.map((p) => summarise(p, reports.filter((r) => r.place_id === p.id), at));
  return at ? list.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0)) : list;
}

// Demo mode writes to this phone only, so a filming phone can add places and
// reviews without an account. Nothing here reaches the server.
const DEMO_KEY = 'socialcall.demo.v1';
type DemoStore = { places: PlaceRow[]; reviews: (ReportRow & { photo_url?: string })[] };
export const demoMode = { on: false };
async function demoLoad(): Promise<DemoStore> {
  const raw = await AsyncStorage.getItem(DEMO_KEY);
  return raw ? JSON.parse(raw) : { places: [], reviews: [] };
}
async function demoSave(d: DemoStore) {
  await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(d));
}
const today = () => new Date().toISOString().slice(0, 10);

async function allPlaces(): Promise<PlaceRow[]> {
  const rows = check<PlaceRow[]>(await supabase.from('places').select('*'));
  return demoMode.on ? [...rows, ...(await demoLoad()).places] : rows;
}
async function reviewsFor(ids: number[]): Promise<ReportRow[]> {
  const real = ids.some((i) => i > 0) ? check<ReportRow[]>(await supabase.from('reviews').select(REPORT_COLS).in('place_id', ids.filter((i) => i > 0))) : [];
  if (!demoMode.on) return real;
  return [...real, ...(await demoLoad()).reviews.filter((r) => ids.includes(r.place_id))];
}

export type NewPlace = { name: string; kind: string; address: string; lat: number; lng: number };

export const api = {
  places: async (at?: At) => withReports(await allPlaces(), at),

  search: async (q: string, at?: At) => {
    const s = q.replace(/[%,()*]/g, ' ').trim();
    if (!s) return [];
    const rows = check<PlaceRow[]>(
      await supabase.from('places').select('*').or(`name.ilike.%${s}%,address.ilike.%${s}%,kind.ilike.%${s}%`).limit(20),
    );
    const low = s.toLowerCase();
    const mine = demoMode.on ? (await demoLoad()).places.filter((p) => `${p.name} ${p.address} ${p.kind}`.toLowerCase().includes(low)) : [];
    return withReports([...mine, ...rows], at);
  },

  place: async (id: number | string, at?: At): Promise<PlaceDetail> => {
    const n = Number(id);
    const local = n < 0 ? (await demoLoad()).places.find((x) => x.id === n) : null;
    const p = local ?? check<PlaceRow>(await supabase.from('places').select('*').eq('id', n).single());
    const rows = (await reviewsFor([p.id]))
      .sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id)
      .slice(0, 60) as (ReportRow & { photo_url?: string })[];
    const posts = n < 0 ? [] : check<{ id: number; body: string; day: string; sample: boolean }[]>(
      await supabase.from('replies').select('id, body, day, sample').eq('place_id', p.id).order('day', { ascending: false }).order('id', { ascending: false }).limit(100),
    );
    const mine = await loadMine();
    return {
      ...summarise(p, rows, at),
      imageUrl: p.image_url,
      items: itemStates(rows),
      photos: [...new Set(rows.map((r) => r.photo_url ?? '').filter(Boolean))].slice(0, 6),
      others: otherStates(rows),
      notes: rows.filter((r) => r.note).slice(0, 5).map((r) => ({ id: r.id, note: r.note, day: r.day, sample: r.sample, mine: !!mine[`review:${r.id}`] })),
      thread: posts.map((r) => ({ ...r, mine: !!mine[`reply:${r.id}`] })),
      sample: rows.length > 0 && rows.every((r) => r.sample),
      googleReviewUrl: p.maps_place_id ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(p.maps_place_id)}` : null,
    };
  },

  // A review carries the place, the items and a note. Nothing about the person,
  // not even though posting needs an account: the table has no user column.
  report: async (id: number | string, found: Partial<Record<Item, Found>>, note: string, photo?: string, others: { label: string; found: Found }[] = []) => {
    const fixed = Object.entries(found).filter(([k, v]) => ITEMS.includes(k as Item) && (v === 'here' || v === 'missing')).map(([k, v]) => ({ item: k, label: '', v: v as Found }));
    const extra = others.map((o) => ({ item: 'other', label: o.label.trim().slice(0, 40), v: o.found })).filter((o) => o.label.length >= 2);
    const all = [...fixed, ...extra];
    if (!all.length) throw new Error('Say what you found for at least one item');
    if (demoMode.on) {
      const d = await demoLoad();
      const base = -Date.now();
      all.forEach((e, i) =>
        d.reviews.push({ id: base - i, place_id: Number(id), item: e.item as Item, label: e.label, found: e.v, note: i === 0 ? note.trim().slice(0, 280) : '', day: today(), sample: false, photo_url: i === 0 ? photo ?? '' : '' }),
      );
      await demoSave(d);
      return { ok: true as const, saved: all.length };
    }
    const photoUrl = photo ? await uploadPhoto(photo) : '';
    const { secret, hash } = await newSecret();
    const rows = all.map((e, i) => ({ place_id: Number(id), item: e.item, label: e.label, found: e.v, note: i === 0 ? note.trim().slice(0, 280) : '', delete_hash: hash, photo_url: i === 0 ? photoUrl : '' }));
    const saved = check<{ id: number }[]>(await supabase.from('reviews').insert(rows).select('id'));
    await remember('review', saved.map((r) => r.id), secret);
    return { ok: true as const, saved: rows.length };
  },

  // A place that isn't listed yet. Nobody is recorded as having added it.
  addPlace: async (p: NewPlace): Promise<number> => {
    const name = p.name.trim().slice(0, 120);
    if (name.length < 2) throw new Error('Give the place a name');
    const row = { name, kind: p.kind.trim().slice(0, 60), address: p.address.trim().slice(0, 160), area: '', lat: p.lat, lng: p.lng, run_by: '', added_by_users: true };
    if (demoMode.on) {
      const d = await demoLoad();
      const id = -Math.floor(Date.now() / 1000);
      d.places.push({ ...row, id, maps_place_id: null, image_url: '' } as PlaceRow);
      await demoSave(d);
      return id;
    }
    return check<{ id: number }>(await supabase.from('places').insert(row).select('id').single()).id;
  },

  // A post in the place's thread. Anonymous; needs a signed-in account.
  post: async (placeId: number, body: string) => {
    const text = body.trim();
    if (!text) throw new Error('Write something first');
    const { secret, hash } = await newSecret();
    const saved = check<{ id: number }>(
      await supabase.from('replies').insert({ place_id: placeId, body: text.slice(0, 500), delete_hash: hash }).select('id').single(),
    );
    await remember('reply', [saved.id], secret);
  },

  flag: async (replyId: number) => {
    const r = await supabase.from('reply_flags').insert({ reply_id: replyId });
    if (r.error && r.error.code !== '23505') throw new Error(r.error.message);
  },

  deleteOwn: async (kind: 'review' | 'reply', id: number) => {
    const mine = await loadMine();
    const secret = mine[`${kind}:${id}`];
    if (!secret) throw new Error('This post was not written on this phone');
    check(await supabase.rpc('delete_own', { kind, row_id: id, secret }));
    delete mine[`${kind}:${id}`];
    await AsyncStorage.setItem(MINE_KEY, JSON.stringify(mine));
  },

  deleteAccount: async () => {
    check(await supabase.rpc('delete_my_account'));
    await supabase.auth.signOut();
  },
};

// Photos go to public storage under a random name; the file says nothing
// about who took it (the picker strips location and camera details).
async function uploadPhoto(uri: string): Promise<string> {
  const body = await (await fetch(uri)).arrayBuffer();
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const up = await supabase.storage.from('review-photos').upload(name, body, { contentType: 'image/jpeg', upsert: false });
  if (up.error) throw new Error(up.error.message);
  return supabase.storage.from('review-photos').getPublicUrl(name).data.publicUrl;
}
