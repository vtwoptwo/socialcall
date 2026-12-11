// SocialCall storage. Everything the app keeps is in these three tables.
// There is deliberately no table for people: no accounts, no cycle dates,
// no symptoms, no location history, no scores. Calls live in memory only.
import { DatabaseSync } from 'node:sqlite';

export const ITEMS = ['pads', 'tampons', 'bin', 'lock'];
export const ITEM_LABELS = { pads: 'Pads', tampons: 'Tampons', bin: 'Sanitary bin', lock: 'Door that locks' };

export function openDb(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS places (
      id INTEGER PRIMARY KEY,
      maps_place_id TEXT UNIQUE,
      name TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      area TEXT NOT NULL DEFAULT '',
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      run_by TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY,
      place_id INTEGER NOT NULL REFERENCES places(id),
      item TEXT NOT NULL CHECK (item IN ('pads','tampons','bin','lock')),
      found TEXT NOT NULL CHECK (found IN ('here','missing')),
      note TEXT NOT NULL DEFAULT '',
      day TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS replies (
      id INTEGER PRIMARY KEY,
      place_id INTEGER NOT NULL REFERENCES places(id),
      text TEXT NOT NULL,
      fixed_on TEXT,
      day TEXT NOT NULL
    );
  `);
  return db;
}

export const today = (d = new Date()) => d.toISOString().slice(0, 10);

export function distanceM(lat1, lng1, lat2, lng2) {
  const r = 6371000;
  const rad = (x) => (x * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return Math.round(2 * r * Math.asin(Math.sqrt(a)));
}

// The latest report per item decides the item's state; the count says how many agree.
export function itemSummary(db, placeId) {
  const rows = db
    .prepare('SELECT item, found, day FROM reports WHERE place_id = ? ORDER BY day DESC, id DESC')
    .all(placeId);
  const out = {};
  for (const item of ITEMS) {
    const mine = rows.filter((r) => r.item === item);
    if (!mine.length) continue;
    const latest = mine[0];
    // The current run: consecutive newest reports that agree with the latest one.
    let run = 0;
    while (run < mine.length && mine[run].found === latest.found) run++;
    out[item] = { found: latest.found, day: latest.day, reports: run, since: mine[run - 1].day };
  }
  return out;
}

export function placeSummary(db, p, from) {
  const items = itemSummary(db, p.id);
  const missing = Object.entries(items).filter(([, v]) => v.found === 'missing').map(([k]) => k);
  const here = Object.entries(items).filter(([, v]) => v.found === 'here').map(([k]) => k);
  const last = db.prepare('SELECT max(day) AS day FROM reports WHERE place_id = ?').get(p.id);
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
    distance: from ? distanceM(from.lat, from.lng, p.lat, p.lng) : null,
    status: missing.length ? 'missing' : here.length ? 'here' : 'unknown',
    here,
    missing,
    lastReport: last?.day ?? null,
  };
}
