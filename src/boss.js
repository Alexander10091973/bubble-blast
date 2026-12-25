// Endgegner. Alle prallen durch den Raum, werden mit Blasen eingeschäumt und stecken dann kurz in einer Riesenblase, in die man springt.
//
// So bleiben die Kämpfe fair:
// - Jeder Angriff kündigt sich sichtbar an (aim), dabei wird der Gegner langsam.
// - Es läuft immer nur ein Angriff, auch bei den Zwillingen. Danach ist Pause (rest).
// - Wer lange an einer Stelle steht, wird dort gezielt angegriffen (camp). Danach ist der Gegner kurz benommen (daze), dann zählt Schaum doppelt.
// - Herbeigerufene Monster haben eine Obergrenze (MAX_HELPERS, bei manchen helpers).
import { TILE, W, H } from './level.js';

export const FOAM_NEED = 14, BOSS_HELD = 420, SPIT_EVERY = 420, MAX_HELPERS = 3, FOG_LIFE = 540, FOG_R = 80;
/** Feuer zum Einsammeln: jedes gibt FIRE_SHOTS Schüsse, ein Treffer zählt so viel wie FIRE_HIT Blasen. */
export const FIRE_EVERY = 600, FIRE_SHOTS = 3, FIRE_HIT = 4;

/* r, grow: Radius bei Stufe 0 und Zuwachs je Stufe. attacks: Angriffe der Reihe nach, siehe ATTACKS. low: tiefer kommt er nicht,
   am Boden ist man also vor Berührung sicher. helpers: Obergrenze herbeigerufener Monster, fireEvery: Abstand der Feuer, sonst MAX_HELPERS und FIRE_EVERY.
   near: Angriff, der dazwischen kommt, wenn der Otter in der Nähe ist. */
export const BOSSES = {
  lump: { r: 15, grow: 3, stages: 3, speed: 1, camp: 'dive' },
  king: { r: 15, grow: 3, stages: 3, speed: 0.85, attacks: ['fan', 'callMix', 'geyser'], camp: 'geyser', pause: 170, low: 172, helpers: 4, fireEvery: 900 },
  zisch: { r: 13, grow: 3, stages: 2, speed: 0.8, attacks: ['flames', 'callTwo'], camp: 'dive', pause: 240, low: 166 },
  zasch: { r: 13, grow: 3, stages: 2, speed: 0.8, attacks: ['callOne', 'pair'], camp: 'dive', pause: 240, low: 166 },
  ghost: { r: 14, grow: 2, stages: 4, speed: 0.9, attacks: ['vanish', 'fan', 'callMix'], camp: 'haunt', pause: 80, low: 168, helpers: 4, fireEvery: 1200 },
  dragon: { r: 14, grow: 1, stages: 3, speed: 1.1, attacks: ['wind', 'bolt', 'fog', 'bolt'], near: 'tail', camp: 'wind', pause: 125, fireEvery: 1200 },
};
const CAST = [['lump'], ['king'], ['zisch', 'zasch'], ['ghost'], ['dragon']];
export const bossRadius = (b) => BOSSES[b.kind].r + b.stage * BOSSES[b.kind].grow;

/** Die Gegner eines Bossraums; level ist die Welt. */
export const newBosses = (level) => CAST[level - 1].map((kind, i) => {
  const b = { kind, x: W * (i ? 0.3 : 0.7), y: 60, vx: i ? 0.7 : -0.7, vy: 0.55, stage: BOSSES[kind].stages, foam: 0, held: 0, cool: 0, spit: 240, t: 0, act: '', aim: 0, doing: 0, rest: 200, turn: 0, gone: 0, daze: 0 };
  return kind === 'dragon' ? { ...b, ph: 0, ox: 0, oy: 0, ...onPath(0) } : b;
});

/* ---- Der Drache schlängelt auf einer festen Bahn, der Körper folgt dem Kopf ---- */
const onPath = (ph) => ({ x: W / 2 + 108 * Math.sin(ph), y: 88 + 36 * Math.sin(2 * ph + 0.6) });
export const SEGMENTS = 11;
/** Der Schwanz schwingt um das Glied HIP. NECK: so viele Glieder zählen als Kopf, nur dort ist der Drache verletzbar. */
export const HIP = 3, NECK = 2, TAIL_NEAR = 100, TAIL_REACH = 120, SWING = 0.9;
/** Trefferflächen [x, y, Radius], Kopf zuerst. */
export function bossParts(b) {
  const parts = [[b.x, b.y, bossRadius(b)]];
  if (b.kind === 'dragon') for (let i = 1; i <= SEGMENTS; i++) {
    const q = onPath(b.ph - i * 0.115), c = i > HIP ? b.curl ?? 0 : 0;
    let x = q.x + b.ox, y = q.y + b.oy + Math.sin(b.t / 14 - i * 0.8) * 3;
    if (c) { // beim Schwung streckt sich der Schwanz, die Spitze hinkt etwas nach
      const [hx, hy] = parts[HIP], n = i - HIP, a = b.swing - b.side * n * 0.05;
      x += (hx + Math.cos(a) * n * 14 - x) * c; y += (hy + Math.sin(a) * n * 14 - y) * c;
    }
    parts.push([x, y, 11 - i * 0.45]);
  }
  return parts;
}
/** Tut dieses Glied weh? Beim Ausholen und Zurückziehen ist der Schwanz harmlos, gefährlich ist nur der Schwung selbst. */
export const stings = (b, i) => i <= HIP || !b.curl || (b.act === 'tail' && b.doing > 0);
export const facing = (b) => (b.kind === 'dragon' ? (b.act && (b.aim || b.doing) && b.dir ? b.dir : Math.cos(b.ph) >= 0 ? 1 : -1) : Math.sign(b.vx) || 1);

export function stepBoss(b, frozen) {
  b.t++;
  if (b.cool) b.cool--;
  if (b.curl && b.act !== 'tail') b.curl = Math.max(0, b.curl - 0.05);
  if (b.held) {
    b.held--;
    if (b.kind === 'dragon') { b.ox += (W / 2 - b.x) * 0.012; b.oy += (108 - b.y) * 0.012; place(b); } // in Reichweite treiben
    else b.y += (90 - b.y) * 0.01 + Math.sin(b.t / 20) * 0.15;
    if (!b.held) b.foam = FOAM_NEED / 2;
    return;
  }
  if (frozen) return;
  if (b.daze > 0) { b.daze--; return; }
  if (b.doing && b.act === 'dive') return; // der Sturzflug bewegt ihn selbst
  const { stages, speed } = BOSSES[b.kind], still = b.act === 'bolt' || b.act === 'tail' ? 0 : 0.35;
  const v = speed * (1 + (stages - b.stage) * (b.kind === 'dragon' ? 0.2 : 0.35)) * (b.aim || b.doing ? still : 1) * (b.flee > 0 ? 3 : 1);
  if (b.flee > 0) b.flee--;
  if (b.kind === 'dragon') { b.ph += 0.0105 * v; b.ox *= 0.985; b.oy *= 0.985; place(b); return; }
  const r = bossRadius(b);
  b.x += b.vx * v; b.y += b.vy * v;
  if (b.kind === 'ghost') { // sichtbar schlingert es, unsichtbar fliegt es schnurgerade weiter
    if (b.gone) b.gone--; else b.y += Math.sin(b.t / 22) * 0.7;
  }
  if (b.x < TILE + r) { b.x = TILE + r; b.vx = Math.abs(b.vx); }
  if (b.x > W - TILE - r) { b.x = W - TILE - r; b.vx = -Math.abs(b.vx); }
  if (b.y < r + 2) { b.y = r + 2; b.vy = Math.abs(b.vy); }
  const low = BOSSES[b.kind].low ?? H - TILE - r;
  if (b.y > low) { b.y = Math.max(low, b.y - 1.6); b.vy = -Math.abs(b.vy); } // nach einem Sturzflug steigt er wieder auf
  b.spit--;
}
const place = (b) => { const q = onPath(b.ph); b.x = q.x + b.ox; b.y = q.y + b.oy; };

/* ---- Angriffe ----
 * aim: Vorwarnung in Schritten. begin: beim Ankündigen. fire: danach. time/during: hält an. can: nur dann möglich.
 * do: { ball(x, y, vx, vy), flame(x), call(b, kinds), fog(b), hurt(x), emit(type, data) } */
const at = (b, p, spread, v, api) => {
  const a = Math.atan2(p.y - 10 - b.y, p.x - b.x), r = bossRadius(b);
  for (const d of spread) api.ball(b.x + Math.cos(a + d) * r, b.y + Math.sin(a + d) * r, Math.cos(a + d) * v, Math.sin(a + d) * v);
};
const room = (g) => (BOSSES[g.bosses[0].kind].helpers ?? MAX_HELPERS) - g.enemies.length;
const far = (g, b) => Math.hypot(g.player.x - b.x, g.player.y - 10 - b.y) > 75; // nie aus nächster Nähe schießen
const aimAt = (b, g) => { b.dir = Math.sign(g.player.x - b.x) || 1; b.angle = Math.atan2(g.player.y - 10 - b.y, g.player.x - b.x); };
/** Der Atem wird mit der Entfernung breiter. */
export const windWidth = (along) => 26 + along * 0.3;
function inWind(b, x, y) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle), dx = x - b.x, dy = y - b.y, along = dx * c + dy * s;
  return along > 0 && Math.abs(dy * c - dx * s) < windWidth(along);
}
/** Ziel, das erst mitwandert und dann feststeht: Der Otter hat Zeit, zur Seite zu gehen. */
const lockOn = (b, g) => { if (b.aim > (b.act === 'geyser' ? 42 : 34)) { const r = b.act === 'geyser' ? 4 : bossRadius(b); b.tx = Math.max(TILE + r, Math.min(W - TILE - r, g.player.x)); b.ty = Math.min(H - TILE - r * 0.8, g.player.y - 10); } };
const ATTACKS = {
  // gegen Stehenbleiben: Sturzflug, Wasserstrahl aus dem Boden, Auftauchen an Ort und Stelle
  dive: { aim: 70, begin: lockOn, aiming: lockOn, time: 36, during(b) { b.x += (b.tx - b.x) * 0.14; b.y += (b.ty - b.y) * 0.14; if (!b.doing) b.daze = DAZE; }, fire(b, g, api) { api.emit('dive'); } },
  haunt: { aim: 80, begin: lockOn, aiming: lockOn, fire(b, g, api) { b.x = b.tx; b.y = b.ty; b.gone = 0; b.daze = DAZE; api.emit('vanish', { x: b.x, y: b.y }); } },
  geyser: { aim: 80, begin: lockOn, aiming: lockOn, time: 32, fire(b, g, api) { api.emit('water'); }, during(b, g, api) { if (Math.abs(g.player.x - b.tx) < GEYSER) api.hurt(b.tx); } },
  // drei Flammen fallen neben und auf den Otter, die Spuren sieht man vorher
  flames: { aim: 65, begin(b, g) { const x = Math.max(76, Math.min(W - 76, g.player.x)); b.marks = [x - 50, x, x + 50]; }, fire(b, g, api) { b.marks.forEach(api.flame); } },
  fan: { aim: 50, can: far, fire(b, g, api) { at(b, g.player, [-0.4, 0, 0.4], 1.3, api); } },
  pair: { aim: 50, can: far, fire(b, g, api) { at(b, g.player, [-0.22, 0.22], 1.3, api); } },
  callOne: { aim: 45, can: (g) => room(g) >= 1, fire(b, g, api) { api.call(b, ['blot']); } },
  callMix: { aim: 45, can: (g) => room(g) >= 1, fire(b, g, api) { api.call(b, ['blot', 'crumb'].slice(0, room(g))); } },
  callTwo: { aim: 45, can: (g) => room(g) >= 2, fire(b, g, api) { api.call(b, ['crumb', 'crumb']); } },
  vanish: { aim: 45, can: (g, b) => !b.gone, fire(b, g, api) { b.gone = 200; b.rest = 70; api.emit('vanish', { x: b.x, y: b.y }); } },
  // der Atem bläst schräg auf den Otter und schiebt ihn weg, stärker als er laufen kann, tut aber nicht weh
  wind: { aim: 50, begin: aimAt, aiming(b, g) { if (b.aim > 20) aimAt(b, g); }, time: 80, during(b, g) {
    const p = g.player;
    if (inWind(b, p.x, p.y - 10)) p.vx += b.dir * (p.ground ? 0.9 : 0.6);
    for (const q of g.bubbles) if (inWind(b, q.x, q.y)) q.vx += b.dir * 0.22;
  }, fire(b, g, api) { api.emit('wind'); } },
  // Schwanzschwung: holt sichtbar aus und fegt dann durch den angezeigten Bogen
  tail: { aim: 80, can(g, b) { const [x, y] = bossParts(b)[HIP]; return !b.curl && Math.hypot(g.player.x - x, g.player.y - 10 - y) < TAIL_NEAR; }, begin(b, g) {
    const [x, y] = bossParts(b)[HIP];
    b.angle = Math.atan2(g.player.y - 10 - y, g.player.x - x); b.side = Math.cos(b.angle) < 0 ? 1 : -1; b.swing = b.angle - b.side * SWING; b.curl = 0;
  }, aiming(b) { b.curl = Math.min(1, b.curl + 0.03); }, time: 26, fire(b, g, api) { b.curl = 1; api.emit('tail'); }, during(b) {
    const k = 1 - b.doing / 26; b.swing = b.angle + b.side * SWING * (2 * k * k * (3 - 2 * k) - 1);
  } },
  fog: { aim: 40, can: (g) => g.fogs.length < 2, begin(b, g) { b.dir = Math.sign(g.player.x - b.x) || 1; }, fire(b, g, api) { api.fog(b); } },
  // Blitz: erst folgt die Ziellinie, dann steht sie fest, dann schlägt er ein
  bolt: { aim: 95, can: far, begin(b, g) { b.dir = Math.sign(g.player.x - b.x) || 1; }, aiming(b, g) {
    if (b.aim > LOCK) b.angle = Math.atan2(g.player.y - 10 - b.y, g.player.x - b.x);
  }, time: 14, fire(b, g, api) { api.emit('strike', { x: b.x, y: b.y }); }, during(b, g, api) {
    const p = g.player, dx = p.x - b.x, dy = p.y - 10 - b.y, c = Math.cos(b.angle), s = Math.sin(b.angle);
    if (dx * c + dy * s > 0 && Math.abs(dy * c - dx * s) < 9) api.hurt(b.x);
  } },
};
export const LOCK = 52, GEYSER = 14, DAZE = 90;
/** So lange darf man im Bosskampf an einer Stelle bleiben, bevor ein gezielter Angriff kommt (60 Schritte sind eine Sekunde). */
export const CAMP = 270, CAMP_ROOM = 38;

/** Einen Schritt lang drohen, angreifen oder verschnaufen. busy: ein anderer Gegner greift gerade an. */
export function stepAttack(b, g, api, busy) {
  const { attacks = [], camp, pause = 0, stages } = BOSSES[b.kind];
  if (b.daze) return;
  const now = ATTACKS[b.act];
  if (b.doing > 0) { b.doing--; now.during?.(b, g, api); if (!b.doing) b.act = ''; return; }
  if (b.aim > 0) {
    now.aiming?.(b, g);
    if (--b.aim > 0) return;
    b.rest = pause - (stages - b.stage) * 20;
    b.doing = now.time ?? 0;
    now.fire(b, g, api);
    for (const o of g.bosses) if (o !== b) o.rest = Math.max(o.rest, 110); // der Zwilling wartet, bis man ausgewichen ist
    if (!b.doing) b.act = '';
    return;
  }
  b.rest--;
  if (busy) return;
  if (g.camp.t >= CAMP && b.rest < pause - 60) { // jetzt gilt es dem, der stehen bleibt
    g.camp.t = 0;
    b.act = camp; b.aim = ATTACKS[camp].aim; ATTACKS[camp].begin(b, g);
    api.emit('aim', { x: b.x, y: b.y });
    return;
  }
  if (b.rest > 0) return;
  const { near } = BOSSES[b.kind], close = near && b.last !== near && ATTACKS[near].can(g, b); // nie zweimal hintereinander
  for (let i = 0; i < attacks.length; i++) {
    const name = close ? near : attacks[b.turn++ % attacks.length], a = ATTACKS[name];
    if (a.can && !a.can(g, b)) continue;
    b.act = b.last = name; b.aim = a.aim; a.begin?.(b, g);
    api.emit('aim', { x: b.x, y: b.y });
    return;
  }
}
/** Der gezielte Angriff hat gesessen: Er schüttelt etwas Schaum ab und saust davon, einstecken lohnt sich also nicht. */
export const dashOff = (b, p) => { b.daze = b.doing = 0; b.act = ''; b.flee = 45; b.foam = Math.max(0, b.foam - 4); b.vx = Math.abs(b.vx) * (p.x < W / 2 ? 1 : -1); b.vy = -Math.abs(b.vy); };
/** Eingeschäumt: der laufende Angriff fällt aus. */
export const calm = (b) => { b.act = ''; b.aim = b.doing = b.gone = b.daze = 0; b.rest = 150; };
