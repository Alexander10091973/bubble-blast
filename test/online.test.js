// Die Prüfung der Zugriffsregeln braucht den Firebase-Emulator:
//   java -jar firebase-database-emulator-v4.11.2.jar --port 9000
//   DB_EMULATOR=http://127.0.0.1:9000 node --test test/online.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as online from '../src/online.js';

const EMU = process.env.DB_EMULATOR, net = globalThis.fetch;
let mem = new Map();
const reset = () => { mem = new Map(); online.configure('https://db.example'); };
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const reply = (v, status = 200) => new Response(JSON.stringify(v), { status });

test('Ohne Namen wird nichts hochgeladen, mit Namen das beste Ergebnis', async () => {
  reset();
  const sent = [];
  globalThis.fetch = async (url, o) => { sent.push(JSON.parse(o.body)); return reply({}); };
  await online.submit(500, 3); await online.submit(200, 9);
  assert.equal(sent.length, 0);
  assert.equal(await online.join('  Mia  '), true);
  const entry = sent[0][`scores/${online.me().id}`];
  assert.deepEqual([entry.name, entry.score, entry.room], ['Mia', 500, 3]);
  await online.submit(400, 5);
  assert.equal(sent.length, 1);
});

test('Ohne Netz wartet das Ergebnis und geht später hinaus', async () => {
  reset();
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  await online.join('Tom');
  assert.equal(await online.submit(900, 4), false);
  assert.equal(online.me().open, true);
  globalThis.fetch = async () => reply({});
  assert.equal(await online.flush(), true);
  assert.equal(online.me().open, false);
});

test('Daten aus dem Netz werden geprüft und sortiert', async () => {
  reset();
  globalThis.fetch = async () => reply({ a: { name: 'A', score: 5, room: 1 }, b: { name: 'Ein viel zu langer Name', score: 9, room: '<b>' }, c: { name: '', score: 99 }, d: null, e: { name: 'E', score: 'x' } });
  assert.deepEqual((await online.top()).map((e) => [e.name, e.score, e.room]), [['Ein viel zu lang', 9, 1], ['A', 5, 1]]);
});

test('Die Android-App darf genau diese Datenbank erreichen', () => {
  const java = readFileSync(new URL('../android/java/io/github/alexander10091973/bubblecrush/MainActivity.java', import.meta.url), 'utf8');
  assert.ok(java.includes(`"${new URL(online.DB_URL).host}"`));
});

test('Zugriffsregeln (Emulator)', { skip: !EMU && 'DB_EMULATOR nicht gesetzt' }, async () => {
  reset();
  const admin = { headers: { Authorization: 'Bearer owner' } };
  const put = await net(`${EMU}/.settings/rules.json?ns=x`, { ...admin, method: 'PUT', body: readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8') });
  assert.equal(put.status, 200, await put.text());
  await net(`${EMU}/.json?ns=x`, { ...admin, method: 'DELETE' });
  globalThis.fetch = (url, o) => net(`${url}${url.includes('?') ? '&' : '?'}ns=x`, o);
  online.configure(EMU);
  const call = async (method, path, body) => (await fetch(`${EMU}/${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) })).status;
  const now = { '.sv': 'timestamp' };

  assert.equal(await online.join('Jörg ß'), true);
  assert.equal(await online.submit(1200, 5), true);
  assert.equal(await online.submit(3400, 8), true);
  const { id, key } = online.me();
  assert.deepEqual((await online.top()).map((e) => [e.name, e.score, e.room, e.me]), [['Jörg ß', 3400, 8, true]]);
  await online.join('Jörg');
  assert.equal((await online.top())[0].name, 'Jörg');

  for (const p of ['.json', 'proof.json', `proof/${id}.json`, 'scores.json', 'scores.json?orderBy="score"&limitToLast=101']) assert.equal(await call('GET', p), 401, p);
  const entry = { name: 'Fremd', score: 9000, room: 2, at: now }, n = 5000, wrong = 'f'.repeat(32), other = 'a'.repeat(20);
  const write = (e, proof, who = id) => call('PATCH', '.json', { [`scores/${who}`]: e, ...(proof && { [`proof/${who}`]: proof }) });
  assert.equal(await write(entry), 401, 'ohne Schlüssel');
  assert.equal(await write(entry, { key: wrong, n }), 401, 'falscher Schlüssel');
  assert.equal(await write(null), 401, 'löschen ohne Schlüssel');
  assert.equal(await write(null, { key: wrong, n }), 401, 'löschen mit falschem Schlüssel');
  assert.equal(await call('PUT', `scores/${id}/name.json`, 'Fremd'), 401);
  assert.equal(await call('DELETE', 'scores.json'), 401);
  assert.equal(await call('DELETE', `proof/${id}.json`), 401);
  assert.equal(await call('PUT', 'neu.json', 1), 401);
  assert.equal(await write({ ...entry, score: 1 }, { key, n }), 401, 'weniger Punkte');
  for (const [why, bad] of Object.entries({ Name: { name: 'x'.repeat(17) }, leer: { name: '' }, Punkte: { score: 1e8 }, Komma: { score: 1.5 }, Text: { score: '5' }, Raum: { room: 0 }, Zeit: { at: 5 }, Zusatz: { hack: 1 } })) {
    assert.equal(await write({ ...entry, ...bad }, { key: wrong, n }, other), 401, why);
  }
  assert.equal(await write(entry, { key: wrong, n }, 'kurz'), 401);
  assert.equal(await write(entry, { key: wrong, n }, other), 200, 'neuer Spieler');
  assert.deepEqual((await online.top()).map((e) => e.name), ['Fremd', 'Jörg']);

  await online.leave();
  assert.deepEqual((await online.top()).map((e) => e.name), ['Fremd']);
  // Eine Antwort geht verloren: der nächste Versuch klappt trotzdem
  const real = globalThis.fetch;
  globalThis.fetch = async (...a) => { await real(...a); throw new TypeError('offline'); };
  assert.equal(await online.join('Wieder da'), false);
  globalThis.fetch = real;
  assert.equal(await online.flush(), true);
  assert.deepEqual((await online.top()).map((e) => e.name), ['Fremd', 'Wieder da']);
});
