import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { openDb } from './db.js';
import { seed } from './seed.js';
import { createApp, createCalls } from './server.js';

async function start(clock) {
  const db = openDb(':memory:');
  seed(db);
  const calls = createCalls(clock);
  const srv = createServer(createApp({ db, calls, googleKey: '' }));
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const api = async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, json: await res.json() };
  };
  return { db, api, close: () => srv.close() };
}

test('places are sorted by distance and carry a status', async (t) => {
  const s = await start();
  t.after(s.close);
  const { json } = await s.api('GET', '/places?lat=52.2019&lng=0.1083');
  assert.equal(json[0].name, 'Department Library');
  assert.equal(json[0].distance, 0);
  assert.equal(json[0].status, 'missing');
  assert.deepEqual(json[0].missing, ['bin']);
  assert.ok(json[0].here.includes('pads'));
});

test('a report stores only the place, the items and the day', async (t) => {
  const s = await start();
  t.after(s.close);
  const r = await s.api('POST', '/places/3/reports', { found: { bin: 'missing', pads: 'here', blood: 'heavy' }, note: 'x', name: 'Ana', cycleDay: 14 });
  assert.equal(r.status, 200);
  assert.equal(r.json.saved, 2);
  const cols = s.db.prepare('PRAGMA table_info(reports)').all().map((c) => c.name);
  assert.deepEqual(cols, ['id', 'place_id', 'item', 'found', 'note', 'day']);
  const place = await s.api('GET', '/places/3');
  assert.equal(place.json.items.bin.found, 'missing');
  assert.equal(place.json.status, 'missing');
  const bad = await s.api('POST', '/places/3/reports', { found: { blood: 'heavy' } });
  assert.equal(bad.status, 400);
});

test('the database has no table about people', async (t) => {
  const s = await start();
  t.after(s.close);
  const tables = s.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name).sort();
  assert.deepEqual(tables, ['places', 'replies', 'reports']);
});

test('calls reach the circle first, then nearby, and vanish after 30 minutes', async (t) => {
  let now = 1_000_000;
  const s = await start(() => now);
  t.after(s.close);
  const c = await s.api('POST', '/calls', { item: 'pad', audience: 'nearby', circle: 'ABC123', placeId: 1, from: 'Mia' });
  assert.equal(c.status, 200);
  assert.equal((await s.api('GET', '/calls?circle=ABC123')).json.length, 1);
  assert.equal((await s.api('GET', '/calls?circle=OTHER')).json.length, 0);
  now += 2 * 60 * 1000;
  const stranger = (await s.api('GET', '/calls?circle=OTHER')).json;
  assert.equal(stranger.length, 1);
  assert.equal(stranger[0].from, '', 'strangers never see the caller name');
  const ans = await s.api('POST', `/calls/${c.json.id}/answer`, { name: 'Ana', circle: 'OTHER' });
  assert.equal(ans.json.coming.name, 'Someone nearby');
  now += 30 * 60 * 1000;
  assert.equal((await s.api('GET', '/calls?circle=ABC123')).json.length, 0);
  assert.equal((await s.api('GET', `/calls/${c.json.id}`)).status, 404);
});

test('painkillers are only asked of your circle', async (t) => {
  const s = await start();
  t.after(s.close);
  const r = await s.api('POST', '/calls', { item: 'painkiller', audience: 'nearby', circle: 'ABC123' });
  assert.equal(r.status, 400);
  const ok = await s.api('POST', '/calls', { item: 'painkiller', audience: 'circle', circle: 'ABC123' });
  assert.equal(ok.status, 200);
});
