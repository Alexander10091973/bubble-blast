// Spielregeln. Kennt weder Bildschirm noch Browser; der Zustand ist reines JSON.
import { TILE, COLS, ROWS, W, H, ROOMS, BONUS_AFTER, PER_WORLD, roomOf, useRoom, find, tileAt } from './level.js';
import { move, JUMP } from './physics.js';
import { KINDS, make, stepEnemy, EW, EH } from './enemies.js';
import { bubble, stepBubble, mingle, radius, MAX_EMPTY, MAX_STREAM, FULL_LIFE } from './bubbles.js';
import { POWERS, GIFT_EVERY, GIFT_LIFE, nextPower } from './powers.js';
import { newBoss, stepBoss, bossRadius, FOAM_NEED, BOSS_HELD, SPIT_EVERY } from './boss.js';

export const VERSION = 3; // Aufbau des Zustands; ältere Zwischenstände werden verworfen
export const PW = 13, PH = 20, HEARTS = 3, MAX_HEARTS = 5;
export const POINTS = [0, 100, 300, 700, 1500, 3000];
export const SWEEP = 150, BOSS_POINTS = 2000, WORD_POINTS = 2000, RAIN_POINTS = 1000, RAIN = 12;
export const ITEM_POINTS = 50, ITEMS = ['soap', 'key', 'button', 'spoon', 'marble'];
export const WORD = 'SAUBER';
const LIFE_AT = [3000, 8000, 15000];
/** Punktzahl für das n-te Extraherz (ab 0): feste Stufen, danach alle 10.000. */
export const lifeAt = (n) => LIFE_AT[n] ?? LIFE_AT.at(-1) + 10000 * (n - LIFE_AT.length + 1);
export const HURRY = 2700, FLOOD = 4500, FLOOD_TOP = 100; // nach 45 Sekunden werden alle wütend, nach 75 steigt Schmutzwasser
const SPEED = 1.35, GRACE = 6, RELOAD = 17, STREAM_RELOAD = 4, ARRIVE = 70, BONUS_TIME = 1200;
export const NO_INPUT = { left: false, right: false, jump: false, blow: false, jumpEdge: false, blowEdge: false, auto: false };

/** Neues Spiel; from setzt in einem späteren Raum ein: { room, score, letters, lives, hearts, god }; god = unverwundbar (Design-Modus). */
export function newGame(seed = 1, from = {}) {
  const g = {
    v: VERSION, seed: seed >>> 0 || 1, nextId: 1, tick: 0, phase: 'play', timer: 0,
    room: from.room ?? 0, bonus: false, god: !!from.god, score: from.score ?? 0, letters: from.letters ?? '', lives: from.lives ?? 0, best: 0, entry: null,
    player: { x: 0, y: 0, vx: 0, vy: 0, dir: 1, ground: true, coyote: 0, buffer: 0, reload: 0, puff: 0, safe: 0, hearts: from.hearts ?? HEARTS, walk: 0 },
    powers: {}, bag: [], seen: [], lastPower: '', events: [],
  };
  enter(g);
  return g;
}

function rnd(g) { // mulberry32
  g.seed = (g.seed + 0x6d2b79f5) >>> 0;
  let t = g.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const emit = (g, type, data = {}) => g.events.push({ type, ...data });
const clampX = (x) => Math.max(TILE + EW, Math.min(W - TILE - EW, x));
const plain = (b) => !b.in.length && !b.kind && !b.letter;
const awake = (g) => g.enemies.filter((e) => !e.wait);
const anItem = (g, x, y, vx, vy, more) => ({ id: g.nextId++, kind: ITEMS[Math.floor(rnd(g) * ITEMS.length)], x: clampX(x), y, vx, vy, life: 540, t: 0, ground: false, ...more });
const addScore = (g, n) => { g.score += n; };

/** Den Raum g.room (oder den Geheimraum) aufbauen. */
function enter(g) {
  const room = roomOf(g), p = g.player;
  useRoom(room);
  Object.assign(g, { phase: 'play', timer: 0, time: 0, level: H + 10, hurt: false, giftIn: 300, specialIn: 200, rain: 0,
    enemies: [], bubbles: [], items: [], gifts: [], shots: [], drops: [], flames: [], balls: [], skip: false, boss: room.boss ? newBoss(room.boss) : null });
  Object.assign(p, find(room, 'T')[0], { vx: 0, vy: 0, dir: 1, ground: true, safe: 90 }); // die Herzen gelten für das ganze Spiel
  if (!g.bonus) g.entry = { room: g.room, score: g.score, letters: g.letters, lives: g.lives };
  for (const [kind, { letter }] of Object.entries(KINDS)) {
    for (const { x, y } of find(room, letter)) g.enemies.push({ ...make(kind, g.nextId++, x, x < W / 2 ? 1 : -1, ARRIVE), y });
  }
  for (const { x, y } of find(room, 'o')) g.items.push(anItem(g, x, y, 0, 0, { life: 1e5, ground: true }));
  emit(g, 'room', { n: g.room + 1, name: room.name, bonus: g.bonus });
}

/** Ein Schritt, 60-mal pro Sekunde. Neue Ereignisse stehen danach in g.events. */
export function step(g, input = NO_INPUT) {
  g.events = [];
  if (g.phase === 'over' || g.phase === 'won') return g;
  useRoom(roomOf(g));
  g.tick++; g.time++;
  for (const k in g.powers) if (--g.powers[k] <= 0) { delete g.powers[k]; emit(g, 'powerEnd', { kind: k }); }
  stepPlayer(g, input);
  if (!g.powers.frost) for (const e of g.enemies) stepEnemy(e, g.player, () => rnd(g), (q) => shoot(g, q));
  stepBalls(g);
  stepShots(g);
  stepDrops(g);
  stepFlames(g);
  stepBubbles(g);
  touchBubbles(g, input);
  stepItems(g);
  stepGifts(g);
  stepSpecials(g);
  if (g.boss) bossTurn(g);
  if (g.phase !== 'over') touchEnemies(g);
  if (g.phase !== 'over') stepWater(g);
  if (g.phase !== 'over') { lifeForPoints(g); progress(g); }
  return g;
}

function progress(g) {
  const room = roomOf(g);
  if (g.phase === 'play') {
    const done = room.bonus ? !g.items.length || g.time >= BONUS_TIME : !g.boss && !g.enemies.length && !g.bubbles.some((b) => b.in.length);
    if (!done) return;
    g.phase = 'clear'; g.timer = room.bonus ? 60 : g.rain || room.boss ? 360 : 200;
    emit(g, 'clear', { world: room.boss ? (g.room + 1) / PER_WORLD : 0 });
  } else if (--g.timer <= 0) {
    if (g.skip) { g.bonus = false; g.room += 2; enter(g); return; }
    if (g.room === ROOMS.length - 1) { g.phase = 'won'; emit(g, 'won'); return; }
    if (BONUS_AFTER.includes(g.room) && !g.bonus && !g.hurt) g.bonus = true;
    else { g.bonus = false; g.room++; }
    enter(g);
  }
}

function stepPlayer(g, input) {
  const p = g.player;
  if (p.safe) p.safe--;
  if (p.reload) p.reload--;
  if (p.puff) p.puff--;
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir) p.dir = dir;
  p.vx += (dir * SPEED * (g.powers.paws ? 1.45 : 1) - p.vx) * (p.ground ? 0.35 : 0.2);
  if (Math.abs(p.vx) < 0.02) p.vx = 0;
  // nachsichtige Sprünge: kurz nach der Kante und kurz vor der Landung
  p.coyote = p.ground ? GRACE : Math.max(0, p.coyote - 1);
  p.buffer = input.jumpEdge ? GRACE : Math.max(0, p.buffer - 1);
  if (p.buffer && p.coyote) { p.vy = -JUMP * (g.powers.paws ? 1.12 : 1); p.buffer = p.coyote = 0; ringing(g); emit(g, 'jump'); }
  move(p, PW, PH);
  if (p.ground) p.walk += Math.abs(p.vx);

  if ((input.blow || input.blowEdge) && !p.reload) {
    p.reload = g.powers.stream && !g.powers.steam ? STREAM_RELOAD : RELOAD; p.puff = 11;
    ringing(g);
    if (g.powers.steam) {
      g.shots.push({ id: g.nextId++, kind: 'steam', x: p.x + p.dir * 8, y: p.y - 11, dir: p.dir, t: 0 });
      emit(g, 'steam');
      return;
    }
    g.bubbles.push(bubble(g.nextId++, p.x + p.dir * 7, p.y - 11, p.dir, !!g.powers.reach));
    const empty = g.bubbles.filter(plain);
    if (empty.length > (g.powers.stream ? MAX_STREAM : MAX_EMPTY)) burst(g, empty[0]);
    emit(g, 'blow');
  }
}
const ringing = (g) => { if (g.powers.ring) addScore(g, 10); };

/* ---- Blasen ---- */
function burst(g, b) { b.dead = true; emit(g, 'burst', { x: b.x, y: b.y, r: radius(b) }); }
const sweepDead = (g) => { g.bubbles = g.bubbles.filter((b) => !b.dead); };
const wrap = (g, e) => ({ ...bubble(g.nextId++, clampX(e.x), Math.max(20, e.y - 7), 0), fly: 0, life: FULL_LIFE, in: [e] });

function stepBubbles(g) {
  for (const b of g.bubbles) {
    stepBubble(b);
    if (b.fly && plain(b)) {
      const e = awake(g).find((q) => Math.abs(q.x - b.x) < 18 && Math.abs(q.y - EH / 2 - b.y) < 17);
      if (e?.armor) { // der Panzer springt ab, die nächste Blase fängt das Wesen
        e.armor = false; e.stun = 30; e.vx = b.vx * 0.5;
        burst(g, b);
        emit(g, 'crack', { x: e.x, y: e.y - 8 });
        continue;
      }
      if (e) {
        g.enemies.splice(g.enemies.indexOf(e), 1);
        b.in.push(e); b.fly = 0; b.vx = 0; b.life = FULL_LIFE; b.since = 0;
        emit(g, 'catch', { x: b.x, y: b.y });
      }
    }
    if (b.life > 0) continue;
    if (!b.in.length) { burst(g, b); continue; }
    b.in.forEach((e, i) => { // zu lange gewartet: alle wieder frei und wütend
      Object.assign(e, { x: clampX(b.x + (i - (b.in.length - 1) / 2) * 5), y: b.y + 6, vx: 0, vy: -1.5, dir: i % 2 ? -1 : 1, angry: true });
      g.enemies.push(e);
    });
    b.dead = true;
    emit(g, 'escape', { x: b.x, y: b.y });
  }
  mingle(g.bubbles.filter((b) => !b.dead), (b) => emit(g, 'merge', { x: b.x, y: b.y, n: b.in.length }), !!g.powers.magnet);
  sweepDead(g);
}

function touchBubbles(g, input) {
  const p = g.player;
  const fell = p.vy; // jede Blase sieht dieselbe Fallbewegung
  for (const b of g.bubbles.slice()) {
    const r = radius(b), dx = b.x - p.x, dy = b.y - (p.y - PH / 2);
    // Von oben auf einer leeren Blase gelandet: hochfedern, auch wenn sie noch fliegt.
    // Das geht nur weiter, solange man springt oder pustet; losgelassen zerplatzt die Blase und man fällt.
    // So klettert man an der Wand: springen, pusten, auf der eigenen Blase landen, wieder pusten.
    if (plain(b) && !p.ground && fell > 0 && b.t > 10 && p.y < b.y + 5 && p.y > b.y - r - 2 && Math.abs(dx) < r + PW / 2 + 2) {
      if (p.vy < 0) continue; // schon abgefedert
      if (input.jump || p.buffer || input.blow || input.auto) {
        p.vy = input.jump || p.buffer ? -4.55 : -4; p.buffer = 0; b.vy = 1.4;
        ringing(g);
        emit(g, 'hop', { x: b.x, y: b.y });
      } else { burst(g, b); p.coyote = GRACE + 2; }
      continue;
    }
    if (b.fly || b.since < 14 || Math.abs(dx) > r + PW / 2 - 1 || Math.abs(dy) > r + PH / 2 - 1) continue;
    if (b.letter) { takeLetter(g, b); continue; }
    if (p.ground) { b.x += Math.sign(dx || 1) * 0.9; continue; } // am Boden schiebt man Blasen vor sich her
    if (b.in.length) popFull(g, b);
    else if (b.kind) popSpecial(g, b); // durch leere Blasen geht es von unten und von der Seite hindurch
  }
  sweepDead(g);
}

function popFull(g, b) {
  const n = b.in.length, points = POINTS[n];
  addScore(g, points); g.best = Math.max(g.best, n);
  b.in.forEach((e, i) => g.items.push(anItem(g, b.x, b.y + 5, (i - (n - 1) / 2) * 0.9, -2.4 - 0.3 * i)));
  b.dead = true;
  if (n > 1) {
    g.giftIn = Math.min(g.giftIn, 40); // mehrere auf einmal: das nächste Werkzeug kommt sofort
    addLetter(g, b.x, b.y);
  }
  emit(g, 'pop', { x: b.x, y: b.y, r: radius(b), n, points });
}

/* ---- Das Wort SAUBER ---- */
function addLetter(g, x, y) {
  const flying = g.bubbles.filter((b) => b.letter).map((b) => b.letter);
  const open = [...WORD].filter((c) => !g.letters.includes(c) && !flying.includes(c));
  if (!open.length) return;
  g.bubbles.push({ ...bubble(g.nextId++, clampX(x), y - 6, 0), fly: 0, life: 900, letter: open[Math.floor(rnd(g) * open.length)] });
}
const moreHearts = (g) => { const p = g.player; p.hearts = Math.max(p.hearts, Math.min(MAX_HEARTS, p.hearts + 1)); };
/** Mit vollen Herzen bleibt das Extraherz stehen und kommt nach dem nächsten Treffer. */
function lifeForPoints(g) {
  g.lives ??= 0; // Zwischenstände aus 0.3
  if (g.score < lifeAt(g.lives) || g.player.hearts >= MAX_HEARTS) return;
  emit(g, 'life', { points: lifeAt(g.lives++) });
  moreHearts(g);
}
function takeLetter(g, b) {
  b.dead = true; g.letters += b.letter;
  emit(g, 'letter', { x: b.x, y: b.y, letter: b.letter });
  if (g.letters.length < WORD.length) return;
  g.letters = ''; addScore(g, WORD_POINTS);
  moreHearts(g);
  emit(g, 'word', { points: WORD_POINTS });
}

/* ---- Wasser, Blitz und Feuer ---- */
function stepSpecials(g) {
  const kinds = roomOf(g).special;
  if (!kinds || g.phase !== 'play' || --g.specialIn > 0) return;
  g.specialIn = 330;
  if (g.bubbles.filter((b) => b.kind).length >= 3) return;
  const gaps = [];
  for (let c = 1; c < COLS - 1; c++) if (tileAt(c, ROWS - 1) === ' ') gaps.push(c * TILE + 8);
  const x = gaps[Math.floor(rnd(g) * gaps.length)] ?? W / 2;
  g.bubbles.push({ ...bubble(g.nextId++, clampX(x), H + 12, 0), fly: 0, life: 1000, kind: kinds[Math.floor(rnd(g) * kinds.length)] });
}
const drop = (g, kind, x, y, dir, wait = 0) => ({ id: g.nextId++, kind, x, y, vx: 0, vy: 0, dir, wait, life: 420, ground: false });

function popSpecial(g, b) {
  b.dead = true;
  const dir = g.player.dir;
  if (b.kind === 'water') for (let i = 0; i < 9; i++) g.drops.push(drop(g, 'water', b.x, b.y, dir, i * 5));
  if (b.kind === 'spark') for (const d of [-1, 1]) g.shots.push({ id: g.nextId++, kind: 'bolt', x: b.x, y: b.y, dir: d, t: 0 });
  if (b.kind === 'fire') g.drops.push(drop(g, 'fire', b.x, b.y, dir));
  emit(g, b.kind, { x: b.x, y: b.y });
}

/** Einen freien Gegner ohne Blase wegräumen (Dampf, Frost, Wasser, Blitz, Feuer). */
function sweep(g, e) {
  g.enemies.splice(g.enemies.indexOf(e), 1);
  addScore(g, SWEEP);
  g.items.push(anItem(g, e.x, e.y - 4, 0, -2.4));
  emit(g, 'sweep', { x: e.x, y: e.y - 7, points: SWEEP });
}
function sweepNear(g, x, y, rx, ry) { for (const e of awake(g)) if (Math.abs(e.x - x) < rx && Math.abs(e.y - EH / 2 - y) < ry) sweep(g, e); }

function stepShots(g) {
  for (const s of g.shots) {
    s.t++; s.x += s.dir * (s.kind === 'bolt' ? 5 : 4);
    sweepNear(g, s.x, s.y, 13, 13);
    if (hitsBoss(g, s.x, s.y, 6)) { foam(g, 3); s.x = -99; }
  }
  g.shots = g.shots.filter((s) => s.x > TILE + 4 && s.x < W - TILE - 4);
}

function stepDrops(g) {
  for (const d of g.drops) {
    if (d.wait) { d.wait--; continue; }
    d.life--;
    if (d.kind === 'water') d.vx = d.ground ? d.dir * 2 : 0;
    const y = d.y;
    move(d, 6, 6);
    if (d.hitWall) d.dir *= -1;
    if (d.y < y - 100) d.life = 0; // unten hinausgelaufen
    sweepNear(g, d.x, d.y - 4, 11, 12);
    if (hitsBoss(g, d.x, d.y, 4)) { foam(g, 1); d.life = 0; }
    if (d.kind === 'fire' && d.ground) {
      d.life = 0;
      for (let i = -3; i <= 3; i++) {
        const x = d.x + i * 11;
        if (tileAt(Math.floor(x / TILE), Math.round(d.y / TILE)) !== ' ' && x > TILE + 4 && x < W - TILE - 4) g.flames.push({ id: g.nextId++, x, y: d.y, life: 200 - Math.abs(i) * 12 });
      }
    }
  }
  g.drops = g.drops.filter((d) => d.life > 0);
}
function stepFlames(g) {
  for (const f of g.flames) { f.life--; sweepNear(g, f.x, f.y - 5, 10, 10); }
  g.flames = g.flames.filter((f) => f.life > 0);
}

/** Nach einer Minute steigt Schmutzwasser. Es wirft den Otter hoch und kostet ein Herz. */
function stepWater(g) {
  const room = roomOf(g), p = g.player;
  if (room.boss || room.bonus) return;
  if (g.phase === 'clear') { g.level = Math.min(H + 10, g.level + 2); return; }
  if (g.time === HURRY) emit(g, 'hurry');
  if (g.time >= HURRY) for (const e of g.enemies) e.angry = true;
  if (g.time > FLOOD) g.level = Math.max(FLOOD_TOP, g.level - 0.07);
  if (g.time <= FLOOD || p.y < g.level + 3) return;
  p.vy = -4.9; p.ground = false;
  if (!p.safe) wound(g, p.x);
}

/* ---- Gegenstände und Werkzeuge ---- */
function stepItems(g) {
  const p = g.player;
  for (const it of g.items) {
    it.t++; it.life--;
    if (it.ground) it.vx = 0;
    move(it, 8, 8);
    if (it.hitWall) it.vx *= -1;
    if (it.t > 20 && Math.abs(it.x - p.x) < 15 && Math.abs(it.y - p.y) < 18) {
      it.life = 0; addScore(g, ITEM_POINTS);
      emit(g, 'item', { x: it.x, y: it.y - 6, points: ITEM_POINTS });
      if (it.rain && g.rain && --g.rain === 0) { addScore(g, RAIN_POINTS); emit(g, 'rainAll', { points: RAIN_POINTS }); }
    } else if (it.life <= 0 && it.rain) g.rain = 0;
  }
  g.items = g.items.filter((it) => it.life > 0);
}

function stepGifts(g) {
  const p = g.player;
  if (g.phase === 'play' && !g.bonus && --g.giftIn <= 0) {
    g.giftIn = GIFT_EVERY;
    const spots = [];
    for (let r = 4; r < ROWS; r++) for (let c = 2; c < COLS - 2; c++) {
      const x = c * TILE + 8, y = r * TILE;
      if (tileAt(c, r) !== ' ' && tileAt(c, r - 1) === ' ' && Math.abs(x - p.x) + Math.abs(y - p.y) > 60 && y < g.level) spots.push([x, y]);
    }
    if (spots.length) {
      const [x, y] = spots[Math.floor(rnd(g) * spots.length)], kind = nextPower(g, () => rnd(g));
      g.gifts.push({ id: g.nextId++, kind, x, y, life: GIFT_LIFE });
      emit(g, 'gift', { x, y });
    }
  }
  for (const it of g.gifts) {
    it.life--;
    if (Math.abs(it.x - p.x) > 16 || Math.abs(it.y - p.y) > 20) continue;
    it.life = 0;
    usePower(g, it.kind);
    emit(g, 'power', { kind: it.kind, x: it.x, y: it.y - 8 });
  }
  g.gifts = g.gifts.filter((q) => q.life > 0);
}

function usePower(g, kind) {
  const start = (k) => { g.powers[k] = POWERS[k].ticks; };
  if (POWERS[kind].ticks) start(kind);
  if (kind === 'lantern') ['stream', 'reach', 'paws'].forEach(start);
  if (kind === 'heart') moreHearts(g);
  if (kind === 'umbrella') { g.skip = true; g.phase = 'clear'; g.timer = 70; g.enemies = []; g.balls = []; g.bubbles = g.bubbles.filter((b) => !b.in.length); }
  if (kind === 'bomb') {
    for (const e of awake(g)) { g.enemies.splice(g.enemies.indexOf(e), 1); g.bubbles.push(wrap(g, e)); }
    foam(g, 6);
  }
  if (kind === 'flood') for (let i = 0; i < 26; i++) g.drops.push(drop(g, 'water', TILE + 10 + ((i * 7) % 18) * 16, 8, i % 2 ? 1 : -1, i * 4));
  if (kind === 'storm') {
    for (const e of awake(g)) { emit(g, 'strike', { x: e.x, y: e.y - 6 }); sweep(g, e); }
    if (g.boss) { emit(g, 'strike', { x: g.boss.x, y: g.boss.y }); foam(g, 6); }
  }
  if (kind === 'potion') {
    g.rain = RAIN;
    for (let i = 0; i < RAIN; i++) g.items.push(anItem(g, 32 + ((i * 5) % RAIN) * 23, 8, 0, -rnd(g) * 3, { rain: true, life: 900 }));
  }
}

/* ---- Matschkugeln und fallende Flammen ---- */
function shoot(g, e) {
  if (e.kind === 'ember') { // fällt durch Plattformen, Mauern und Blasen
    g.balls.push({ id: g.nextId++, kind: 'flame', x: e.x, y: e.y - 4, vx: 0, vy: e.angry ? 2 : 1.5, life: 300 });
    emit(g, 'flame', { x: e.x, y: e.y });
  } else ball(g, e.x + e.dir * 9, e.y - 9, e.dir * (e.angry ? 2.4 : 1.8), 0);
}
function ball(g, x, y, vx, vy) { g.balls.push({ id: g.nextId++, x, y, vx, vy, life: 300 }); emit(g, 'spit', { x, y }); }
function stepBalls(g) {
  const p = g.player;
  if (!g.powers.frost) for (const q of g.balls) {
    q.x += q.vx; q.y += q.vy; q.life--;
    const ghost = q.kind === 'flame';
    if ((!ghost && tileAt(Math.floor(q.x / TILE), Math.floor(q.y / TILE)) === '#') || q.y > H + 10 || q.y < 0) q.life = 0;
    const b = !ghost && g.bubbles.find((o) => !o.dead && plain(o) && Math.hypot(o.x - q.x, o.y - q.y) < radius(o) + 3);
    if (b) { q.life = 0; burst(g, b); } // Blasen fangen Matsch ab
    else if (q.life > 0 && Math.abs(q.x - p.x) < 10 && Math.abs(q.y - (p.y - PH / 2)) < 12 && !p.safe) { q.life = 0; wound(g, q.x - q.vx * 9); }
  }
  g.balls = g.balls.filter((q) => q.life > 0);
  sweepDead(g);
}

/* ---- Endgegner ---- */
const hitsBoss = (g, x, y, r) => g.boss && !g.boss.held && Math.hypot(g.boss.x - x, g.boss.y - y) < bossRadius(g.boss) + r;
function foam(g, n) {
  const b = g.boss;
  if (!b || b.held) return;
  b.foam += n;
  if (b.foam < FOAM_NEED) { emit(g, 'foam', { x: b.x, y: b.y }); return; }
  b.foam = FOAM_NEED; b.held = BOSS_HELD;
  emit(g, 'bossHeld', { x: b.x, y: b.y });
}
function bossTurn(g) {
  const b = g.boss, p = g.player, r = bossRadius(b);
  stepBoss(b, !!g.powers.frost);
  for (const q of g.bubbles) {
    if (!plain(q) || !hitsBoss(g, q.x, q.y, 6)) continue;
    burst(g, q);
    if (!b.cool) { b.cool = 7; foam(g, 1); }
  }
  sweepDead(g);
  if (b.spit <= 0) {
    b.spit = SPIT_EVERY;
    if (g.enemies.length < 3) { g.enemies.push(spat(g, b, ['crumb', 'blot', 'fluff', 'spitter'][Math.floor(rnd(g) * Math.min(4, b.level + 4 - b.stage))] ?? 'crumb', 0)); emit(g, 'spit', { x: b.x, y: b.y }); }
  }
  if (b.level > 1 && b.shoot <= 0 && !b.held) { // der Rohrkönig zielt mit drei Kugeln
    b.shoot = 300;
    const a = Math.atan2(p.y - 10 - b.y, p.x - b.x);
    for (const d of [-0.35, 0, 0.35]) ball(g, b.x + Math.cos(a + d) * r, b.y + Math.sin(a + d) * r, Math.cos(a + d) * 1.6, Math.sin(a + d) * 1.6);
  }
  const near = Math.hypot(b.x - p.x, b.y - (p.y - PH / 2));
  if (!b.held) { if (near < r + 3 && !p.safe) wound(g, b.x); return; }
  if (near > r + 9 || p.ground) return;
  addScore(g, BOSS_POINTS);
  p.vy = -4; p.safe = Math.max(p.safe, 90);
  b.stage--; b.held = 0; b.foam = 0;
  emit(g, 'bossPop', { x: b.x, y: b.y, r, points: BOSS_POINTS, left: b.stage });
  if (b.stage > 0) { for (let i = -1; i <= 1; i++) g.enemies.push(spat(g, b, i ? 'crumb' : 'blot', i)); return; }
  for (let i = 0; i < 14; i++) g.items.push(anItem(g, b.x, b.y, (i - 6.5) * 0.45, -2 - rnd(g) * 2));
  g.boss = null;
  for (const e of awake(g)) sweep(g, e);
  g.enemies = []; g.balls = [];
  for (const q of g.bubbles.filter((q) => q.in.length)) popFull(g, q);
  sweepDead(g);
}
const spat = (g, b, kind, i) => ({ ...make(kind, g.nextId++, clampX(b.x + i * 14), i < 0 ? -1 : 1), y: b.y, vy: -2 });

/* ---- Treffer ---- */
function touchEnemies(g) {
  const p = g.player;
  const e = awake(g).find((q) => Math.abs(q.x - p.x) < 11 && Math.abs(q.y - p.y) < 14);
  if (!e) return;
  if (g.powers.frost) { sweep(g, e); return; }
  if (!p.safe) wound(g, e.x);
}
function wound(g, fromX) {
  const p = g.player;
  if (g.phase !== 'play' && g.phase !== 'clear') return;
  if (g.god) { p.safe = 60; return; }
  p.hearts--; p.safe = 120; g.hurt = true;
  // wie im Original: ein Treffer beruhigt alle, und die Zeit beginnt von vorn
  for (const e of g.enemies) e.angry = false;
  g.time = 0; g.level = H + 10;
  p.vy = Math.min(p.vy, -2.6); p.vx = Math.sign(p.x - fromX || 1) * 3;
  emit(g, 'hurt', { x: p.x, y: p.y - 8 });
  if (p.hearts <= 0) { g.phase = 'over'; emit(g, 'over'); }
}

export { H, W };
