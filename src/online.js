// Gemeinsame Bestenliste (Firebase Realtime Database über REST, ohne SDK und ohne Anmeldung).
//
// scores/<Spieler>  bestes Ergebnis je Gerät: { name, score, room, at }, für alle lesbar.
// proof/<Spieler>   { key, n }, für niemanden lesbar: nur wer den geheimen Schlüssel des Geräts kennt, darf den Eintrag ändern.
//                   n steigt bei jeder Änderung.
// Die Zugriffsregeln stehen in database.rules.json. Kein DOM; in Node testbar.

/** Adresse der Datenbank, kein Geheimnis: den Schutz übernehmen die Regeln. Leer = Bestenliste aus. */
export const DB_URL = 'https://bubblecrush-30d87-default-rtdb.europe-west1.firebasedatabase.app';
export const LIMIT = 100, NAME_MAX = 16; // passend zu database.rules.json
const KEY = 'bubble-crush.online';

let base = DB_URL, sending = null;
export function configure(url) { base = url; }
export const enabled = () => !!base;

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const store = (me) => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* geht auch ohne */ } };
const hex = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
export const cleanName = (s) => [...String(s ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, NAME_MAX).join('').slice(0, NAME_MAX).trim();

/** Dieses Gerät: { id, name, score, room, open }; ohne Namen macht es nicht mit. open = wartet auf das Hochladen. */
export const me = load;

async function request(path, options = {}) {
  const res = await fetch(`${base}/${path}`, { cache: 'no-store', signal: AbortSignal.timeout(12000), ...options });
  if (!res.ok) throw new Error(`Bestenliste: ${res.status}`);
  return res.json();
}

/** Mitmachen oder Namen ändern. */
export function join(name) {
  const mine = load();
  mine.id ??= hex(10); mine.key ??= hex(16);
  mine.name = cleanName(name); mine.open = mine.score > 0;
  store(mine);
  return flush();
}

/** Ergebnis merken, wenn es das beste ist; hochgeladen wird nur, wer einen Namen eingetragen hat. */
export function submit(score, room) {
  const mine = load();
  if (score > (mine.score ?? 0)) store({ ...mine, score, room, open: true });
  return flush();
}

const patch = (mine, entry) => {
  mine.n = (mine.n ?? 0) + 1;
  store({ ...load(), n: mine.n }); // vorher merken: geht nur die Antwort verloren, klappt der nächste Versuch trotzdem
  return request('.json', { method: 'PATCH', body: JSON.stringify({ [`scores/${mine.id}`]: entry, [`proof/${mine.id}`]: { key: mine.key, n: mine.n } }) });
};

/** Lädt Wartendes hoch. Wirft nie; true, wenn nichts mehr wartet. */
export function flush() {
  return (sending = (sending ?? Promise.resolve()).then(async () => {
    const mine = load();
    if (!mine.open || !mine.name) return !mine.open;
    if (!base) return false;
    try {
      await patch(mine, { name: mine.name, score: mine.score, room: mine.room, at: { '.sv': 'timestamp' } });
      const now = load(); // inzwischen kann ein neues Ergebnis oder ein neuer Name dazugekommen sein
      store({ ...now, open: now.score !== mine.score || now.name !== mine.name });
      return true;
    } catch { return false; }
  }));
}

/** Eigenen Eintrag löschen. Wirft bei Fehlern. */
export async function leave() {
  await flush();
  const mine = load();
  if (mine.id) await patch(mine, null);
  const { score, room, id, key, n } = load();
  store({ id, key, n, score, room, open: false });
}

/** Die besten Ergebnisse, bestes zuerst. Daten aus dem Netz werden geprüft. Wirft bei Fehlern. */
export async function top() {
  const data = await request(`scores.json?orderBy="score"&limitToLast=${LIMIT}`), mine = load().id;
  return Object.entries(data ?? {})
    .map(([id, e]) => ({ name: cleanName(e?.name), score: Math.floor(Number(e?.score)) || 0, room: Math.floor(Number(e?.room)) || 1, at: Number(e?.at) || 0, me: id === mine }))
    .filter((e) => e.name && e.score > 0)
    .sort((a, b) => b.score - a.score || a.at - b.at);
}
