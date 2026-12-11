// SocialCall local server: node:http + node:sqlite, no dependencies.
//   node server/server.js            (port 8792, data in server/socialcall.db)
// Optional: GOOGLE_PLACES_API_KEY enables place search through Google Places (read-only).
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ITEMS, openDb, placeSummary, itemSummary, today } from './db.js';
import { seed } from './seed.js';

const CALL_TTL_MS = 30 * 60 * 1000;
const CIRCLE_FIRST_MS = Number(process.env.CIRCLE_FIRST_MS ?? 2 * 60 * 1000);
const CALL_ITEMS = ['pad', 'tampon', 'painkiller', 'other'];
const MAX_NOTE = 280;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Calls are never written to disk. Each one is deleted 30 minutes after it starts.
export function createCalls(now = () => Date.now()) {
  const calls = new Map();
  const sweep = () => {
    for (const [id, c] of calls) if (c.expiresAt <= now()) calls.delete(id);
  };
  return {
    create({ item, audience, circle, placeId, placeName, from }) {
      if (!CALL_ITEMS.includes(item)) throw new HttpError(400, 'Unknown item');
      if (!['circle', 'nearby'].includes(audience)) throw new HttpError(400, 'Audience must be circle or nearby');
      if (item === 'painkiller' && audience !== 'circle') throw new HttpError(400, 'Painkillers are only asked of your circle');
      if (!circle || typeof circle !== 'string') throw new HttpError(400, 'A circle code is required');
      const t = now();
      const call = {
        id: randomUUID(),
        item,
        audience,
        circle: circle.slice(0, 32),
        placeId: placeId ?? null,
        placeName: String(placeName ?? '').slice(0, 80),
        from: String(from ?? '').slice(0, 24),
        createdAt: t,
        expiresAt: t + CALL_TTL_MS,
        coming: null,
      };
      calls.set(call.id, call);
      return call;
    },
    // Circle members see their circle's calls at once; others see nearby calls after CIRCLE_FIRST_MS.
    visible(circle) {
      sweep();
      const t = now();
      return [...calls.values()]
        .filter((c) => c.circle === circle || (c.audience === 'nearby' && t - c.createdAt >= CIRCLE_FIRST_MS))
        .map((c) => ({ ...c, mine: false, fromCircle: c.circle === circle, from: c.circle === circle ? c.from : '' }));
    },
    get(id) {
      sweep();
      const c = calls.get(id);
      if (!c) throw new HttpError(404, 'This call has ended');
      return c;
    },
    answer(id, name, circle) {
      const c = this.get(id);
      c.coming = { name: c.circle === circle ? String(name ?? '').slice(0, 24) : 'Someone nearby', at: now() };
      return c;
    },
    end(id) {
      calls.delete(id);
    },
    size() {
      sweep();
      return calls.size;
    },
  };
}

async function googleSearch(q, near, key) {
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.primaryTypeDisplayName',
    },
    body: JSON.stringify({
      textQuery: q,
      maxResultCount: 10,
      ...(near ? { locationBias: { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 3000 } } } : {}),
    }),
  });
  if (!res.ok) throw new HttpError(502, `Google Places answered ${res.status}`);
  const data = await res.json();
  return (data.places ?? []).map((p) => ({
    mapsPlaceId: p.id,
    name: p.displayName?.text ?? 'Unnamed place',
    address: p.formattedAddress ?? '',
    kind: p.primaryTypeDisplayName?.text ?? '',
    lat: p.location?.latitude,
    lng: p.location?.longitude,
  }));
}

export function createApp({ db, calls = createCalls(), googleKey = process.env.GOOGLE_PLACES_API_KEY } = {}) {
  const getPlace = (id) => {
    const p = db.prepare('SELECT * FROM places WHERE id = ?').get(Number(id));
    if (!p) throw new HttpError(404, 'No such place');
    return p;
  };
  const upsertPlace = (g) => {
    db.prepare(
      `INSERT INTO places (maps_place_id, name, kind, address, lat, lng) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(maps_place_id) DO UPDATE SET name = excluded.name, address = excluded.address`,
    ).run(g.mapsPlaceId, g.name, g.kind, g.address, g.lat, g.lng);
    return db.prepare('SELECT * FROM places WHERE maps_place_id = ?').get(g.mapsPlaceId);
  };
  const nearOf = (url) => {
    const lat = Number(url.searchParams.get('lat'));
    const lng = Number(url.searchParams.get('lng'));
    return Number.isFinite(lat) && Number.isFinite(lng) && url.searchParams.has('lat') ? { lat, lng } : null;
  };

  const routes = [
    ['GET', /^\/health$/, () => ({ ok: true, calls: calls.size() })],
    ['GET', /^\/places$/, (_m, url) => {
      const near = nearOf(url);
      const list = db.prepare('SELECT * FROM places').all().map((p) => placeSummary(db, p, near));
      return near ? list.sort((a, b) => a.distance - b.distance) : list;
    }],
    ['GET', /^\/places\/(\d+)$/, ([, id], url) => {
      const p = getPlace(id);
      const reports = db
        .prepare('SELECT item, found, note, day FROM reports WHERE place_id = ? ORDER BY day DESC, id DESC LIMIT 30')
        .all(p.id);
      const replies = db.prepare('SELECT text, fixed_on AS fixedOn, day FROM replies WHERE place_id = ? ORDER BY day DESC, id DESC').all(p.id);
      const notes = reports.filter((r) => r.note).slice(0, 5).map((r) => ({ note: r.note, day: r.day }));
      return {
        ...placeSummary(db, p, nearOf(url)),
        items: itemSummary(db, p.id),
        notes,
        replies,
        googleReviewUrl: p.maps_place_id ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(p.maps_place_id)}` : null,
      };
    }],
    // A report is only about the place. Any field not listed here is dropped.
    ['POST', /^\/places\/(\d+)\/reports$/, ([, id], _url, body) => {
      const p = getPlace(id);
      const found = body?.found ?? {};
      const entries = Object.entries(found).filter(([k, v]) => ITEMS.includes(k) && (v === 'here' || v === 'missing'));
      if (!entries.length) throw new HttpError(400, 'Say what you found for at least one item');
      const note = String(body?.note ?? '').trim().slice(0, MAX_NOTE);
      const day = today();
      const ins = db.prepare('INSERT INTO reports (place_id, item, found, note, day) VALUES (?, ?, ?, ?, ?)');
      entries.forEach(([item, v], i) => ins.run(p.id, item, v, i === 0 ? note : '', day));
      return { ok: true, saved: entries.length, day };
    }],
    ['POST', /^\/places\/(\d+)\/replies$/, ([, id], _url, body) => {
      const p = getPlace(id);
      const text = String(body?.text ?? '').trim().slice(0, MAX_NOTE);
      if (!text) throw new HttpError(400, 'A reply needs text');
      db.prepare('INSERT INTO replies (place_id, text, fixed_on, day) VALUES (?, ?, ?, ?)').run(p.id, text, body?.fixed ? today() : null, today());
      return { ok: true };
    }],
    ['GET', /^\/search$/, async (_m, url) => {
      const q = (url.searchParams.get('q') ?? '').trim();
      const near = nearOf(url);
      if (!q) return [];
      if (googleKey) {
        const found = await googleSearch(q, near, googleKey);
        return found.filter((g) => Number.isFinite(g.lat)).map((g) => placeSummary(db, upsertPlace(g), near));
      }
      return db
        .prepare('SELECT * FROM places WHERE name LIKE ? OR address LIKE ? LIMIT 20')
        .all(`%${q}%`, `%${q}%`)
        .map((p) => placeSummary(db, p, near));
    }],
    ['POST', /^\/calls$/, (_m, _url, body) => {
      let placeName = '';
      if (body?.placeId) placeName = getPlace(body.placeId).name;
      return calls.create({ ...body, placeName });
    }],
    ['GET', /^\/calls$/, (_m, url) => calls.visible(url.searchParams.get('circle') ?? '')],
    ['GET', /^\/calls\/([\w-]+)$/, ([, id]) => calls.get(id)],
    ['POST', /^\/calls\/([\w-]+)\/answer$/, ([, id], _url, body) => calls.answer(id, body?.name, body?.circle)],
    ['DELETE', /^\/calls\/([\w-]+)$/, ([, id]) => {
      calls.end(id);
      return { ok: true };
    }],
  ];

  return async function handle(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    const url = new URL(req.url, 'http://localhost');
    try {
      const route = routes.find(([m, re]) => m === req.method && re.test(url.pathname));
      if (!route) throw new HttpError(404, 'Not found');
      let body = null;
      if (req.method === 'POST') {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 16_000) throw new HttpError(413, 'Too large');
        }
        try {
          body = raw ? JSON.parse(raw) : {};
        } catch {
          throw new HttpError(400, 'Invalid JSON');
        }
      }
      const out = await route[2](url.pathname.match(route[1]), url, body);
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(out));
    } catch (e) {
      const status = e.status ?? 500;
      if (status === 500) console.error(e);
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: status === 500 ? 'Server error' : e.message }));
    }
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.env.SOCIALCALL_DB ?? fileURLToPath(new URL('./socialcall.db', import.meta.url));
  const db = openDb(file);
  if (!db.prepare('SELECT count(*) AS n FROM places').get().n) seed(db);
  const port = Number(process.env.PORT ?? 8792);
  createServer(createApp({ db })).listen(port, '0.0.0.0', () => {
    console.log(`SocialCall server on http://0.0.0.0:${port}`);
    console.log(process.env.GOOGLE_PLACES_API_KEY ? 'Google Places search: on' : 'Google Places search: off (local places only)');
  });
}
