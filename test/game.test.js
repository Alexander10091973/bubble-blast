import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, fireLine, howClose, step, NO_INPUT, TUB_POINTS, POINTS, HEARTS, MAX_HEARTS, HURRY, FLOOD, WORD, lifeAt, RAIN, RAIN_POINTS, ITEM_POINTS } from '../src/game.js';
import { bubble, FULL_LIFE } from '../src/bubbles.js';
import { crumb, make } from '../src/enemies.js';
import { POWERS, CHOICES, CHEST_FIRE } from '../src/powers.js';
import { ROOMS, BONUS, BONUS_AFTER, PER_WORLD, WORLDS, ROWS, COLS, H, TILE, find, useRoom } from '../src/level.js';
import { move, JUMP } from '../src/physics.js';
import { botInput } from '../src/bot.js';
import { bossParts } from '../src/boss.js';

// Für die Regeltests ein fester Übungsraum an Stelle von Raum 2, damit neue Karten sie nicht stören.
const real = [...ROOMS];
ROOMS[1] = { name: 'Übungsraum', look: [0, 'kettle'], map: [
    '#                  #',
    '#                  #',
    '#                  #',
    '#                  #',
    '#        K         #',
    '#     ========     #',
    '#                  #',
    '#   K          K   #',
    '# =====      ===== #',
    '#                  #',
    '#      K           #',
    '#    ==========    #',
    '#                  #',
    '#        T         #',
    '####    ####    ####'] };

const run = (g, n, input = {}) => { const seen = []; for (let i = 0; i < n; i++) { step(g, { ...NO_INPUT, ...input }); seen.push(...g.events.map((e) => e.type)); } return seen; };
/** Raum 2 (zwei Bodenlücken) mit einem Wesen, das nie ankommt: so endet der Raum nicht. */
const empty = (room = 1) => { const g = newGame(5, { room }); g.enemies = [{ ...crumb(99, 60, 1), wait: 1e9 }]; g.bosses = []; g.giftIn = g.specialIn = 1e9; Object.assign(g.player, { x: 160, y: 224 }); return g; };
const full = (id, x, y, n = 1) => { const b = bubble(id, x, y, 1); b.fly = 0; b.vx = 0; b.life = FULL_LIFE; b.since = 50; b.in = Array.from({ length: n }, (_, i) => crumb(id * 10 + i, x, 1)); return b; };
const gift = (g, kind) => { g.gifts = [{ id: 7, kind, x: g.player.x, y: g.player.y, life: 9 }]; };
const crumbs = (g, n, dist) => { g.enemies = Array.from({ length: n }, (_, i) => ({ ...crumb(50 + i, g.player.x + dist + i * 3, 1), y: g.player.y })); };
const special = (g, kind) => { g.bubbles = [{ ...bubble(5, g.player.x, g.player.y - 52, 0), fly: 0, since: 50, kind }]; step(g, { ...NO_INPUT, jumpEdge: true }); return run(g, 30, { jump: true }); };

test('Karten: Format stimmt, alle stehen auf festem Grund, Plattformen sind erreichbar', () => {
  assert.equal(ROOMS.length, 50);
  for (const room of [...real, BONUS]) {
    assert.equal(room.map.length, ROWS, room.name);
    for (const r of room.map) { assert.equal(r.length, COLS, room.name); assert.match(r, /^#.*#$/); }
    assert.equal(find(room, 'T').length, 1, room.name);
    for (const c of 'TKBSGPo') for (const { x, y } of find(room, c)) assert.notEqual(room.map[y / TILE][Math.floor(x / TILE)], ' ', `${room.name}: ${c} schwebt`);
  }
});

test('Sprung reicht auf die nächste Plattform', () => {
  const g = empty();
  step(g, { ...NO_INPUT, jump: true, jumpEdge: true });
  run(g, 90, { jump: true });
  assert.equal(g.player.y, 11 * 16);
});

test('Ein Sprung kurz vor der Landung zählt noch', () => {
  const g = empty();
  g.player.y -= 8; g.player.ground = false; g.player.vy = 2;
  step(g, { ...NO_INPUT, jumpEdge: true });
  assert.ok(run(g, 8).includes('jump'));
});

test('Durch die Lücke fällt man oben wieder hinein', () => {
  const g = empty();
  g.player.x = 5.5 * 16;
  run(g, 60);
  assert.ok(g.player.y < H);
  run(g, 200);
  assert.ok(g.player.ground);
});

test('Blase fängt einen Krümel, zu lange warten macht ihn wütend', () => {
  const g = empty();
  g.enemies = [{ ...crumb(98, g.player.x + 30, -1), y: g.player.y }];
  assert.ok(run(g, 25, { blow: true }).includes('catch'));
  assert.equal(g.enemies.length, 0);
  assert.ok(run(g, FULL_LIFE + 5).includes('escape'));
  assert.equal(g.enemies[0].angry, true);
});

test('Gefüllte Blasen verschmelzen, höchstens fünf Wesen passen hinein', () => {
  const g = empty();
  g.bubbles = [full(1, 150, 40, 2), full(2, 160, 40, 2), full(3, 170, 40, 3)];
  run(g, 60);
  assert.deepEqual(g.bubbles.map((b) => b.in.length).sort(), [3, 4]);
});

test('Volle Blase anspringen bringt Punkte, Gegenstände und einen Buchstaben', () => {
  const g = empty();
  g.bubbles = [full(1, g.player.x, g.player.y - 52, 3)];
  step(g, { ...NO_INPUT, jump: true, jumpEdge: true });
  const seen = run(g, 30, { jump: true });
  assert.ok(seen.includes('pop'));
  assert.ok(g.score >= POINTS[3]);
  assert.ok(g.letters.length === 1 || g.bubbles.some((b) => b.letter));
});

test('Mit gehaltener Sprungtaste federt man auf leeren Blasen', () => {
  const g = empty(), b = bubble(1, 128, 134, 1);
  Object.assign(b, { fly: 0, vx: 0, since: 50 });
  g.bubbles = [b]; Object.assign(g.player, { x: 128, y: 104, ground: false });
  const seen = run(g, 40, { jump: true });
  assert.ok(seen.includes('hop'));
  assert.ok(!seen.includes('burst'));
});

test('Wer alles loslässt, hört auf zu federn', () => {
  const g = empty(), b = bubble(1, 128, 134, 1);
  Object.assign(b, { fly: 0, vx: 0, since: 50 });
  g.bubbles = [b]; Object.assign(g.player, { x: 128, y: 104, ground: false });
  const seen = run(g, 90);
  assert.ok(!seen.includes('hop') && seen.includes('burst'));
  assert.ok(g.player.ground);
});

test('An der Wand kann man mit eigenen Blasen beliebig hoch klettern', () => {
  for (const held of [true, false]) { // mit beiden Knöpfen oder nur mit Pusten; Raum 7 verlangt es
    const g = empty(6);
    Object.assign(g.player, { x: 24, dir: -1 });
    let top = g.player.y;
    step(g, { ...NO_INPUT, jump: true, jumpEdge: true, blow: true });
    for (let i = 0; i < 600; i++) { step(g, { ...NO_INPUT, blow: true, jump: held }); top = Math.min(top, g.player.y); }
    assert.ok(top < 5 * 16, `Höhe ${top}, Taste gehalten: ${held}`);
  }
});

test('In jeder Welt gibt es einen Raum, dessen Nester man ohne Blasen nicht erreicht', () => {
  WORLDS.forEach((name, w) => {
    const room = real.slice(w * PER_WORLD, (w + 1) * PER_WORLD).find((r) => r.climb);
    assert.ok(room, name);
    useRoom(room);
    // alle Standplätze, die man mit Laufen und Springen erreicht: mit einem Richtungswechsel in der Luft
    const start = find(room, 'T')[0], seen = new Set(), todo = [start];
    while (todo.length) {
      const from = todo.pop(), key = `${Math.round(from.x / 3)},${from.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      for (const jump of [0, 1]) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const turn of a === b ? [0] : [8, 16, 24, 32, 44]) {
        const e = { x: from.x, y: from.y, vx: a * 1.35, vy: jump * -JUMP, ground: !jump };
        for (let i = 0; i < 200; i++) {
          e.vx += ((i < turn ? a : b) * 1.35 - e.vx) * (e.ground ? 0.35 : 0.2);
          move(e, 13, 20);
          if (e.ground && (jump ? i > 3 : i > 6)) { todo.push({ x: e.x, y: e.y }); break; }
        }
      }
    }
    const nests = [...'KBSGP'].flatMap((c) => find(room, c)).filter((m) => ![...seen].some((k) => { const [x, y] = k.split(',').map(Number); return y === m.y && Math.abs(x * 3 - m.x) < 12; }));
    assert.ok(nests.length >= 2, `${room.name}: ${nests.length}`);
  });
});

test('Farbaufgabe: richtige Reihenfolge gibt die Truhe, falsche nur keinen Lohn', () => {
  WORLDS.forEach((name, w) => {
    const room = real.slice(w * PER_WORLD, (w + 1) * PER_WORLD).find((r) => r.order);
    assert.ok(room, name);
    const kinds = newGame(1, { room: real.indexOf(room) }).enemies.map((e) => e.kind);
    for (const k of kinds) assert.ok(room.order.includes(k), `${room.name}: ${k} hat keine Reihe`);
    for (const k of room.order) assert.ok(kinds.filter((q) => q === k).length >= 2, `${room.name}: ${k}`);
  });
  const start = () => { const g = newGame(3, { room: 2 }); g.giftIn = 1e9; g.player.hearts = 2; return g; };
  const without = (g, kind, n = 9) => { g.enemies = g.enemies.filter((e) => e.kind !== kind || n-- <= 0); return run(g, 1); };
  const good = start();
  assert.deepEqual(good.order.kinds, ['blot', 'crumb']);
  assert.ok(without(good, 'blot').includes('orderStep'));
  assert.ok(!without(good, 'crumb', 1).includes('orderFail'));
  assert.ok(without(good, 'crumb').includes('chest'));
  assert.equal(good.phase, 'clear');
  Object.assign(good.player, { x: good.gifts[0].x, y: good.gifts[0].y });
  assert.ok(run(good, 2).includes('chestOpen'));
  assert.equal(good.player.hearts, 2); assert.ok(good.items.length >= RAIN && good.choosing); // kein Extraherz, dafür eine Kraft
  const bad = start();
  assert.ok(without(bad, 'crumb', 1).includes('orderFail'));
  without(bad, 'blot'); assert.ok(!without(bad, 'crumb').includes('chest'));
  assert.equal(bad.phase, 'clear'); assert.equal(bad.gifts.length, 0); // geschafft ist der Raum trotzdem
});

test('Kraft aus der Truhe: aussuchen, aufheben, auslösen, gilt genau einen Raum', () => {
  const g = empty(4), tick = g.tick;
  g.choosing = true;
  run(g, 5, { powerEdge: true }); step(g, { ...NO_INPUT, pick: 'quatsch' });
  assert.ok(g.choosing && g.tick === tick, 'alles steht still, bis gewählt ist');
  step(g, { ...NO_INPUT, pick: 'reach' });
  assert.ok(!g.choosing && g.held === 'reach' && !g.powers.reach);
  g.phase = 'clear'; g.timer = 1; g.hurt = true; step(g, { ...NO_INPUT, powerEdge: true });
  assert.equal(g.room, 5); assert.equal(g.held, 'reach', 'im geräumten Raum verpufft sie nicht'); assert.equal(g.entry.held, 'reach');
  step(g, { ...NO_INPUT, powerEdge: true });
  assert.equal(g.held, '');
  g.enemies = [{ ...crumb(99, 60, 1), wait: 1e9 }]; g.god = true;
  run(g, 5000); assert.ok(g.powers.reach > 0, 'hält den ganzen Raum');
  g.phase = 'clear'; g.timer = 1; run(g, 1);
  assert.equal(g.room, 6); assert.ok(!g.powers.reach);
  for (const held of CHOICES) {
    const q = newGame(2, { room: 6, held }); step(q, { ...NO_INPUT, powerEdge: true });
    assert.ok(held === 'fire' ? q.player.fire === CHEST_FIRE : q.powers[held]);
  }
  const top = (held) => { const q = empty(); q.held = held; step(q, { ...NO_INPUT, powerEdge: true, jumpEdge: true }); let y = 999; for (let i = 0; i < 40; i++) { step(q); y = Math.min(y, q.player.y); } return y; };
  assert.ok(top('spring') < top('') - 20);
});

test('Verhakte Blasen platzen zusammen, bloßes Berühren reicht nicht', () => {
  const row = (g, dist, kinds = [null, null, null]) => { // eine volle Blase über dem Otter, daneben weitere im festen Abstand
    const y = g.player.y - 40, b = full(1, g.player.x, y);
    g.bubbles = [b, ...kinds.map((k, i) => (k ? Object.assign(full(i + 2, g.player.x + dist * (i + 1), y), { in: [make(k, 90 + i, 0, 1)] }) : { ...bubble(i + 2, g.player.x + dist * (i + 1), y, 0), fly: 0, vx: 0, since: 50 }))];
    return run(g, 30, { jumpEdge: true }), g;
  };
  assert.equal(row(empty(), 17).bubbles.length, 0);
  assert.equal(row(empty(), 25).bubbles.length, 3);
  const g = empty(); // Farbaufgabe: die falsche Farbe kommt frei und ist wütend
  g.order = { kinds: ['crumb', 'blot'], at: 0, left: [3, 1], failed: false };
  row(g, 17, [null, 'blot', null]);
  assert.ok(!g.order.failed); assert.equal(g.bubbles.length, 0);
  assert.ok(g.enemies.find((e) => e.kind === 'blot').angry); assert.equal(g.player.hearts, HEARTS);
  const m = empty(); // gemischte Blase: nur, wer dran ist, wird geräumt
  m.order = { kinds: ['crumb', 'blot'], at: 0, left: [4, 1], failed: false };
  m.bubbles = [full(1, m.player.x, m.player.y - 40), { ...full(2, m.player.x + 17, m.player.y - 40, 2), in: [make('blot', 80, 0, 1), crumb(81, 0, 1)], life: 400 }];
  m.bubbles[0].in = Array.from({ length: 4 }, (_, i) => crumb(70 + i, 0, 1)); // zu voll zum Verschmelzen
  run(m, 30, { jumpEdge: true });
  assert.ok(!m.order.failed); assert.deepEqual(m.enemies.filter((e) => !e.wait).map((e) => e.kind), ['blot']);
});

test('Waschzuber: zu viele Blasen locken höchstens drei Monster ohne Punkte an, Sparen gibt einen Bonus', () => {
  const rooms = real.filter((r) => r.tub);
  assert.equal(rooms.length, 2);
  for (const r of rooms) assert.ok(!r.climb && !r.order && !r.boss && !BONUS_AFTER.includes(real.indexOf(r)) && r.map[r.tub.y / TILE][r.tub.x / TILE] !== ' ');
  const room = real.indexOf(rooms[0]), g = newGame(1, { room, god: true });
  g.giftIn = g.specialIn = 1e9; g.enemies = [{ ...crumb(99, 60, 1), wait: 1e9 }];
  const blow = (n) => { for (let i = 0; i < n; i++) { g.player.reload = 0; run(g, 1, { blow: true }); g.bubbles = []; } };
  blow(rooms[0].tub.holds - 1); assert.equal(g.enemies.length, 1);
  blow(1); assert.equal(g.enemies.length, 2);
  blow(200); assert.equal(g.enemies.length, 4);
  const score = g.score, extra = g.enemies.filter((e) => e.extra);
  g.enemies = []; g.bubbles = [{ ...full(1, g.player.x, g.player.y - 40), in: extra }];
  const seen = run(g, 30, { jumpEdge: true });
  assert.ok(seen.includes('pop') && !seen.includes('tubClean')); assert.equal(g.score, score);
  const h = newGame(1, { room }); h.enemies = [];
  assert.ok(run(h, 1).includes('tubClean')); assert.equal(h.score, TUB_POINTS);
});

test('Eine einzige Blase trägt nach oben, auch wenn man im Takt tippt, und füllt den Waschzuber nicht', () => {
  for (const held of [() => true, (i) => i % 24 < 12]) {
    const g = empty(6);
    Object.assign(g.player, { x: 26, y: 170, ground: false, dir: 1 });
    g.bubbles = [{ ...bubble(1, 28, 190, 1), fly: 0, vx: 0, t: 20, since: 50 }];
    let top = 999;
    for (let i = 0; i < 420; i++) { step(g, { ...NO_INPUT, jump: held(i), jumpEdge: i % 24 === 0 && held(1) !== held(13) }); top = Math.min(top, g.player.y); }
    assert.ok(top < 90, `nur bis ${top}`);
  }
  const g = empty(); g.tub = { fill: 5, out: 0 };
  Object.assign(g.player, { x: 100, y: 170, ground: false }); g.bubbles = [{ ...bubble(1, 100, 190, 1), fly: 0, vx: 0, t: 20, since: 50 }];
  run(g, 200, { jump: true }); assert.equal(g.tub.fill, 4);
});

test('Berührung kostet ein Herz, danach ist man kurz geschützt', () => {
  const g = empty();
  g.player.safe = 0;
  g.enemies.push({ ...crumb(1, g.player.x, 1), y: g.player.y });
  run(g, 30);
  assert.equal(g.player.hearts, HEARTS - 1);
});

test('Farbaufgabe: Die große Anzeige kommt nur beim Betreten, nicht nach einem Treffer', () => {
  const g = newGame(5, { room: 2 }); run(g, 200); g.player.safe = 0;
  Object.assign(g.player, { x: g.enemies[0].x, y: g.enemies[0].y }); run(g, 2);
  assert.equal(g.player.hearts, HEARTS - 1); assert.ok(g.time < 5);
  assert.ok(g.tick - g.order.since > 180);
});

test('Das letzte Monster wird wütend, aber nicht in Raum 1 und 2, und ein Treffer beruhigt es', () => {
  const alone = (room) => { const g = newGame(5, { room }); g.enemies = [{ ...crumb(99, 60, 1), y: g.player.y }]; g.player.x = 250; g.player.safe = 1e4; return g; };
  for (const room of [0, 1]) { const g = alone(room); run(g, 5); assert.equal(g.enemies[0].angry, false); }
  const g = alone(4); assert.ok(run(g, 1).includes('lastOne')); assert.equal(g.enemies[0].angry, true);
  g.player.safe = 0; Object.assign(g.player, { x: g.enemies[0].x, y: g.enemies[0].y }); run(g, 3);
  assert.equal(g.player.hearts, HEARTS - 1); run(g, 20); assert.equal(g.enemies[0].angry, false);
  const two = alone(4); two.enemies.push(crumb(98, 100, 1)); run(two, 5); assert.ok(two.enemies.every((e) => !e.angry));
  two.bubbles = [full(5, 200, 60)]; two.enemies.pop(); run(two, 5); assert.equal(two.enemies[0].angry, false, 'das andere steckt nur in einer Blase');
});

test('Wer trödelt, macht alle wütend; später steigt Schmutzwasser, ein Treffer beruhigt', () => {
  const g = empty();
  g.time = HURRY - 2; g.player.safe = 0;
  assert.ok(run(g, 5).includes('hurry'));
  assert.ok(g.enemies.every((e) => e.angry));
  g.time = FLOOD;
  assert.ok(run(g, 600).includes('hurt'));
  assert.ok(g.enemies.every((e) => !e.angry), 'ein Treffer beruhigt alle');
});

test('Jeder Raum bringt neue Werkzeuge, zuerst die Schaumdüse', () => {
  const seen = [];
  for (let room = 0; room < 20; room++) {
    const g = empty(room), kinds = [];
    for (let i = 0; i < 18; i++) { g.giftIn = 1; g.gifts = []; step(g); kinds.push(g.gifts[0].kind); if (i) assert.notEqual(kinds[i], kinds[i - 1]); }
    if (!room) assert.equal(kinds[0], 'stream');
    for (const k of kinds) assert.ok(POWERS[k].from <= room + 1);
    seen.push(...kinds);
  }
  assert.equal(new Set(seen).size, Object.values(POWERS).filter((p) => p.from <= 50).length); // Sprungfedern nur aus der Truhe
});

test('Schaumdüse pustet viel schneller und hört wieder auf', () => {
  const g = empty(), blows = (n) => run(g, n, { blow: true }).filter((t) => t === 'blow').length;
  const before = blows(120);
  gift(g, 'stream');
  assert.ok(blows(120) >= before * 3);
  run(g, 720);
  assert.ok(!g.powers.stream);
});

test('Schaumbombe fängt alle Wesen', () => {
  const g = empty(); crumbs(g, 4, 60); gift(g, 'bomb'); step(g);
  assert.equal(g.enemies.length, 0);
  assert.equal(g.bubbles.reduce((n, b) => n + b.in.length, 0), 4);
});

test('Frostuhr hält Wesen an, Berühren räumt sie weg', () => {
  const g = empty(); g.player.safe = 0; crumbs(g, 1, 40); gift(g, 'frost'); step(g);
  const x = g.enemies[0].x;
  run(g, 10); assert.equal(g.enemies[0].x, x);
  run(g, 60, { right: true });
  assert.equal(g.enemies.length, 0);
  assert.equal(g.player.hearts, HEARTS);
});

test('Heißer Dampf fegt Wesen weg, statt Blasen zu pusten', () => {
  const g = empty(); crumbs(g, 2, 24); gift(g, 'steam'); step(g);
  run(g, 60, { blow: true });
  assert.equal(g.enemies.length, 0);
  assert.equal(g.bubbles.length, 0);
});

test('Magnet zieht volle Blasen von weit her zusammen', () => {
  const g = empty(); gift(g, 'magnet');
  g.bubbles = [full(1, 60, 60, 2), full(2, 250, 60, 2)];
  run(g, 200);
  assert.deepEqual(g.bubbles.map((b) => b.in.length), [4]);
});

test('Große Reichweite und Flinke Pfoten: weiter und schneller', () => {
  const dist = (kind) => { const g = empty(); g.player.x = 90; g.player.y = 176; if (kind) gift(g, kind); step(g); step(g, { ...NO_INPUT, blow: true }); const b = g.bubbles[0], x0 = b.x; run(g, 38); const flown = b.x - x0; g.player.x = 170; g.player.y = 176; g.player.vx = 0; const s = g.player.x; run(g, 30, { right: true }); return [flown, g.player.x - s]; };
  const plain = dist(), reach = dist('reach'), paws = dist('paws');
  assert.ok(reach[0] > plain[0] * 1.4);
  assert.ok(paws[1] > plain[1] * 1.3);
});

test('Wunderlaterne, Goldring, Extraherz und Gewitterlampe', () => {
  let g = empty(); gift(g, 'lantern'); step(g);
  assert.deepEqual(Object.keys(g.powers).sort(), ['paws', 'reach', 'stream']);
  g = empty(); gift(g, 'ring'); step(g); step(g, { ...NO_INPUT, blow: true });
  assert.equal(g.score, 10);
  g = empty(); for (let i = 0; i < 5; i++) { gift(g, 'heart'); step(g); }
  assert.equal(g.player.hearts, MAX_HEARTS);
  g = empty(); crumbs(g, 3, 60); gift(g, 'storm'); step(g);
  assert.equal(g.enemies.length, 0);
});

test('Wasserkanne spült Wesen von den Plattformen', () => {
  const g = empty(); g.enemies = [120, 60, 250].map((x, i) => ({ ...crumb(60 + i, x, 1), y: i ? 176 : 128 }));
  gift(g, 'flood');
  assert.ok(run(g, 400).filter((t) => t === 'sweep').length >= 2);
});

test('Zaubertrank: alle Schätze sammeln gibt einen Bonus', () => {
  const g = empty(); gift(g, 'potion'); step(g);
  assert.equal(g.items.length, RAIN);
  for (const it of g.items) Object.assign(it, { t: 50, x: g.player.x, y: g.player.y });
  step(g);
  assert.equal(g.score, RAIN * ITEM_POINTS + RAIN_POINTS);
});

test('Wasser-, Blitz- und Feuerblase räumen Wesen weg', () => {
  for (const kind of ['water', 'spark', 'fire']) {
    const g = empty(0); g.player.safe = 1e9;
    g.enemies = kind === 'spark' ? [-60, 60].map((d, i) => ({ ...crumb(40 + i, 160 + d, 1), y: 190, wait: 0 })) : [130, 178, 190].map((x, i) => ({ ...crumb(41 + i, x, 1), y: 224 }));
    if (kind === 'spark') { g.bubbles = []; g.enemies.forEach((e) => { e.y = 176; }); g.player.y = 176 + 48; }
    const seen = special(g, kind);
    assert.ok(seen.includes(kind), kind);
    assert.ok([...seen, ...run(g, 200)].includes('sweep'), `${kind} trifft nicht`);
  }
});

test('Das Wort SAUBER gibt ein Extraherz', () => {
  const g = empty();
  g.letters = WORD.slice(0, 5);
  g.bubbles = [{ ...bubble(5, g.player.x, g.player.y - 8, 0), fly: 0, since: 50, letter: 'R' }];
  assert.ok(run(g, 2).includes('word'));
  assert.equal(g.player.hearts, HEARTS + 1);
  assert.equal(g.letters, '');
});

test('Extraherzen nach Punkten, auch nach Neustart eines Raums nur einmal', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(lifeAt), [3000, 8000, 15000, 25000, 35000]);
  const g = empty();
  g.score = 2999; step(g); assert.equal(g.player.hearts, HEARTS);
  g.score = 3000; assert.ok(run(g, 3).includes('life')); assert.equal(g.player.hearts, HEARTS + 1);
  run(g, 50); assert.equal(g.player.hearts, HEARTS + 1);
  g.player.hearts = MAX_HEARTS; g.score = 8000;
  assert.ok(!run(g, 5).includes('life'));
  g.player.hearts--; assert.ok(run(g, 5).includes('life'));
  assert.equal(g.lives, 2);
  g.enemies = []; run(g, 210);
  const again = newGame(1, g.entry); step(again);
  assert.equal(again.score, 8000); assert.equal(again.lives, 2); assert.equal(again.player.hearts, HEARTS);
});

test('Geheimraum nur, wenn Raum 5 ohne Herzverlust geschafft ist', () => {
  for (const hurt of [false, true]) {
    const g = newGame(3, { room: BONUS_AFTER[0] });
    g.enemies = []; g.hurt = hurt; run(g, 210);
    assert.equal(g.bonus, !hurt);
    assert.equal(g.room, hurt ? 5 : 4);
    if (hurt) continue;
    run(g, 1300);
    assert.equal(g.bonus, false);
    assert.equal(g.room, 5);
  }
});

test('Der Klumpen: einschäumen, hineinspringen, dreimal', () => {
  const g = newGame(3, { room: 9 }), seen = [];
  for (let i = 0; i < 3; i++) {
    for (let n = 0; n < 400 && !g.bosses[0].held; n++) { g.bubbles.push({ ...bubble(900 + n, g.bosses[0].x, g.bosses[0].y, 0) }); seen.push(...run(g, 1)); }
    assert.ok(g.bosses[0].held);
    Object.assign(g.player, { x: g.bosses[0].x, y: g.bosses[0].y + 8, ground: false, vy: 1 });
    seen.push(...run(g, 2));
  }
  assert.equal(seen.filter((t) => t === 'bossPop').length, 3);
  assert.equal(g.bosses.length, 0);
  run(g, 400);
  assert.equal(g.room, 10);
});

/** Bosskampf Schritt für Schritt; der Otter steht still und ist unverwundbar. */
const watch = (room, n, look) => { const g = newGame(4, { room, god: true }); for (let i = 0; i < n; i++) { step(g, NO_INPUT); look(g, i); } return g; };

test('Endgegner: nie zwei Angriffe zugleich, jeder kündigt sich an, höchstens drei Helfer (manche vier)', () => {
  for (const room of [19, 29, 39, 49]) {
    const acts = new Set(), before = new Map();
    watch(room, 6000, (g) => {
      if (g.time < 4000) g.camp.t = 0; // erst die normalen Angriffe, dann der gegen Stehenbleiben
      const busy = g.bosses.filter((b) => b.aim || b.doing);
      assert.ok(busy.length <= 1, `Raum ${room + 1}: zwei Angriffe zugleich`);
      assert.ok(g.enemies.length <= ([19, 39].includes(room) ? 4 : 3), `Raum ${room + 1}: ${g.enemies.length} Helfer`);
      for (const b of g.bosses) {
        const last = before.get(b.kind) ?? {};
        if (b.act && b.act !== last.act) assert.ok(b.aim >= 39, `${b.act} ohne Vorwarnung`);
        if (b.act) acts.add(b.kind + b.act);
        before.set(b.kind, { act: b.act });
      }
      if (g.time % 900 === 0) g.enemies = [];
    });
    assert.ok(acts.size >= { 19: 3, 29: 5, 39: 4, 49: 3 }[room], [...acts].join(' '));
  }
});

test('Wer im Bosskampf stehen bleibt, wird angegriffen; ausweichen macht den Gegner benommen, einstecken nicht', () => {
  for (const [room, act] of [[9, 'dive'], [39, 'haunt']]) for (const dodge of [true, false]) {
    const g = newGame(4, { room }), b = g.bosses[0], p = g.player; let dazed = false, hit = 0;
    Object.assign(b, { x: 250, y: 60, rest: -99 }); Object.assign(p, { x: 100, y: 224, safe: 0 }); p.hearts = 9;
    g.camp = { x: 100, y: 224, t: 270 };
    run(g, 1); assert.equal(b.act, act);
    for (let i = 0; i < 130 && !dazed && !hit; i++) { g.enemies = []; run(g, 1, { right: dodge && b.aim < 34 && p.x < 170 }); hit = 9 - p.hearts; dazed = b.daze > 0 && !b.aim && !hit; if (dazed && dodge) break; }
    assert.equal(hit, dodge ? 0 : 1, `${act} ${dodge}`); assert.equal(b.daze > 0, dodge);
  }
});

test('Das Waschgespenst fliegt unsichtbar geradeaus', () => {
  let last = null, straight = 0;
  watch(39, 3000, ({ bosses: [b], camp }) => {
    camp.t = 0;
    if (last && b.gone && last.gone && !b.aim && !last.aim && Math.sign(b.vy) === last.vy && b.y < 167 && b.y > 30) { assert.ok(Math.abs(Math.abs(b.y - last.y) - 0.55 * 0.9) < 1e-6); straight++; }
    last = { gone: b.gone, aim: b.aim, y: b.y, vy: Math.sign(b.vy) };
  });
  assert.ok(straight > 100);
});

test('Drache: Atem schiebt ohne zu verletzen, der Blitz trifft nur auf der Linie', () => {
  const attack = (act, more, place) => { const g = newGame(1, { room: 49 }), b = g.bosses[0]; Object.assign(b, { act, aim: 1, dir: 1, ...more }); Object.assign(g.player, { safe: 0, ...place(b) }); return g; };
  const wind = attack('wind', { aim: 50 }, () => ({ x: 250, y: 224 })); // der Drache ist oben, der Otter läuft unten dagegen an
  let least = 250;
  for (let i = 0; i < 125; i++) { run(wind, 1, { left: i > 50 }); if (i > 60) least = Math.max(least, wind.player.x); }
  assert.ok(least > 265, `nur bis ${least}`); assert.equal(wind.player.hearts, HEARTS);
  for (const [off, hearts] of [[0, HEARTS - 1], [30, HEARTS]]) {
    const g = attack('bolt', { angle: Math.PI / 2 }, (b) => ({ x: b.x + off, y: 224 }));
    run(g, 12); assert.equal(g.player.hearts, hearts, `${off} neben der Linie`);
  }
});

test('Drache: nur am Kopf verletzbar, der ganze Körper tut weh', () => {
  const g = newGame(1, { room: 49 }), b = g.bosses[0], p = g.player;
  Object.assign(b, { rest: 9999 }); Object.assign(p, { x: 30, y: 224 });
  const at = (i) => { const [x, y] = bossParts(b)[i]; return { x, y }; };
  g.bubbles = [{ ...bubble(900, 0, 0, 1), fly: 0, vx: 0, ...at(8) }];
  assert.ok(run(g, 1).includes('clink')); assert.equal(b.foam, 0);
  g.bubbles = [{ ...bubble(901, 0, 0, 1), fly: 0, vx: 0, ...at(0) }];
  run(g, 1); assert.equal(b.foam, 1);
  const tail = at(9); Object.assign(p, { x: tail.x, y: tail.y + 10, vy: 0, safe: 0 }); g.bubbles = [];
  run(g, 1); assert.equal(p.hearts, HEARTS - 1);
});

test('Drache: Der Schwanzschwung kommt nur aus der Nähe, mit Vorwarnung, und trifft den, der stehen bleibt', () => {
  const start = (dist) => { const g = newGame(1, { room: 49 }), b = g.bosses[0]; b.ph = 0.4; run(g, 1); const [x, y] = bossParts(b)[3]; Object.assign(b, { rest: 1 }); g.camp.t = 0; return { g, b, spot: { x: x + 5, y: y + dist, vx: 0, vy: 0, safe: 0 } }; };
  const far = start(130); Object.assign(far.g.player, far.spot); far.g.player.y = 224; far.g.player.x = 20; run(far.g, 1); assert.notEqual(far.b.act, 'tail');
  const { g, b, spot } = start(90); let warned = 0, hit = 0;
  for (let i = 0; i < 140 && !hit; i++) { Object.assign(g.player, spot); run(g, 1); if (b.act === 'tail' && b.aim) { warned++; assert.equal(g.player.hearts, HEARTS, 'beim Ausholen harmlos'); } hit = HEARTS - g.player.hearts; }
  assert.ok(warned >= 60, `nur ${warned} Schritte Vorwarnung`); assert.equal(hit, 1);
});

test('Aufmunterung: fast geschafft und knapp nur, wenn es stimmt', () => {
  const g = newGame(2, { room: 19 }), b = g.bosses[0];
  assert.equal(howClose(g), 0);
  b.stage = 1; assert.equal(howClose(g), 2);
  Object.assign(b, { stage: 2, foam: 10 }); assert.equal(howClose(g), 1);
  const r = newGame(2, { room: 4 }); r.phase = 'over'; assert.equal(howClose(r), 0);
  r.enemies.length = 1; assert.equal(howClose(r), 1);
});

test('Ist das Gespenst unsichtbar, fliegt Feuer nur geradeaus und die Linie verrät nichts', () => {
  for (const gone of [100, 0]) {
    const g = newGame(2, { room: 39, god: true });
    Object.assign(g.player, { x: 160, y: 224, dir: -1, fire: 1 });
    Object.assign(g.bosses[0], { x: 235, y: 200, vx: 0, vy: 0, rest: 9999, gone });
    const { points, blind } = fireLine(g);
    assert.equal(blind, gone > 0);
    assert.equal(points.every(([x, y]) => x < 160 && Math.abs(y - 213) < 1e-6), gone > 0);
    run(g, 1, { blowEdge: true });
    assert.equal(Math.sign(g.shots[0].vx), gone ? -1 : 1);
  }
});

test('Plattformen halten Feuer auf, bei freiem Weg trifft es', () => {
  for (const [x, y, free] of [[160, 60, false], [230, 200, true]]) { // mittlere Plattform dazwischen, daneben nichts
    const g = newGame(2, { room: 19, god: true });
    Object.assign(g.player, { x: 160, y: 224, fire: 1 });
    Object.assign(g.bosses[0], { x, y, vx: 0, vy: 0, rest: 9999 });
    assert.equal(fireLine(g).free, free);
    const seen = [...run(g, 1, { blowEdge: true }), ...run(g, 60)];
    assert.equal(seen.includes('fizzle'), !free);
    assert.equal(g.bosses[0].foam >= 4, free);
  }
});

test('Zwillinge: Feuer einsammeln, drei Schüsse treffen viel stärker als Blasen', () => {
  const g = newGame(2, { room: 29, god: true });
  assert.equal(g.bosses.length, 2);
  g.gifts = [{ id: 7, kind: 'fire', x: g.player.x, y: g.player.y, life: 9 }];
  assert.ok(run(g, 1).includes('fires'));
  assert.equal(g.player.fire, 3);
  run(g, 90, { blow: true });
  assert.equal(g.player.fire, 0);
  assert.ok(g.bosses.reduce((s, b) => s + b.foam, 0) >= 8, 'mindestens zwei Schüsse treffen');
  g.bosses[0].stage = 1; Object.assign(g.bosses[0], { held: 400 }); // einen besiegen: der andere kämpft weiter
  Object.assign(g.player, { x: g.bosses[0].x, y: g.bosses[0].y + 8, ground: false }); run(g, 1);
  assert.deepEqual([g.bosses.length, g.phase], [1, 'play']);
  Object.assign(g.bosses[0], { stage: 1, held: 400 }); Object.assign(g.player, { x: g.bosses[0].x, y: g.bosses[0].y + 8, ground: false }); run(g, 1);
  assert.equal(g.bosses.length, 0);
  assert.ok(g.gifts.some((q) => q.kind === 'heart'), 'Extraherz als Belohnung');
});

test('Strömung trägt Blasen, Mauern halten gepustete Blasen auf', () => {
  let g = empty(2); // Umluft
  g.bubbles = [full(1, 60, 40)]; run(g, 420);
  assert.ok(g.bubbles[0].x > 180, `x = ${g.bubbles[0].x}`);
  g = empty(3); // Tasse: von innen gegen die Wand pusten
  Object.assign(g.player, { x: 180, y: 160 }); step(g, { ...NO_INPUT, blow: true });
  let far = 0; for (let i = 0; i < 35; i++) { step(g); far = Math.max(far, g.bubbles[0].x); }
  assert.ok(far < 13 * TILE);
});

test('Durch Mauern springt man von unten, seitlich halten sie auf', () => {
  const g = empty(3);
  Object.assign(g.player, { x: 150, y: 12 * TILE });
  step(g, { ...NO_INPUT, jump: true, jumpEdge: true }); run(g, 80);
  assert.equal(g.player.y, 10 * TILE); // steht in der Tasse
  run(g, 200, { right: true });
  assert.ok(g.player.x < 13 * TILE);
});

test('Spucker spuckt Matsch: er verletzt, Blasen fangen ihn ab, der Design-Modus schützt', () => {
  const shoot = (god, block) => {
    const g = empty(); g.player.safe = 0; g.god = god;
    g.enemies.push({ ...make('spitter', 70, 185, -1), y: 224, rest: 1 }); g.player.x = 135;
    for (let i = 0; i < 90 && g.player.hearts === HEARTS; i++) { if (block) g.bubbles = [{ ...bubble(5, 155, 214, 0), fly: 0, in: [] }]; g.enemies[1].x = 185; step(g); }
    return g.player.hearts;
  };
  assert.equal(shoot(false, false), HEARTS - 1);
  assert.equal(shoot(false, true), HEARTS);
  assert.equal(shoot(true, false), HEARTS);
});

test('Glutkopf: die Flamme fällt durch Plattformen und Blasen und verletzt', () => {
  const g = empty(); g.player.safe = 0; // steht unter der Plattform in der Mitte
  g.enemies.push({ ...make('ember', 70, 160, 1), y: 80, rest: 1 });
  let warned = 0;
  for (let i = 0; i < 200 && g.player.hearts === HEARTS; i++) {
    g.bubbles = [{ ...bubble(5, 160, 130, 0), fly: 0 }];
    Object.assign(g.enemies[1], { x: 160, y: 80 }); warned += g.enemies[1].aim > 0 && !g.balls.length; step(g);
    assert.equal(g.bubbles.length, 1);
  }
  assert.equal(g.player.hearts, HEARTS - 1);
  assert.ok(warned >= 30, 'kündigt sich an');
});

test('Panzerling: erste Blase knackt den Panzer, zweite fängt ihn', () => {
  const g = empty(), hit = () => { g.bubbles = [bubble(g.nextId++, g.enemies[1].x, g.enemies[1].y - 8, 1)]; return run(g, 1); };
  g.enemies.push({ ...make('shell', 70, 240, -1), y: 224 });
  const first = hit();
  assert.ok(first.includes('crack') && !first.includes('catch'));
  assert.equal(g.enemies.length, 2);
  assert.ok(hit().includes('catch'));
  assert.equal(g.enemies.length, 1);
});

test('Die Herzen gelten für das ganze Spiel, im neuen Raum gibt es keine zurück', () => {
  const g = empty(0); g.enemies = []; g.player.hearts = 1;
  run(g, 230);
  assert.deepEqual([g.room, g.player.hearts], [1, 1]);
});

test('Schirm trägt zwei Räume weiter, der Drache beendet das Spiel', () => {
  let g = empty(4); gift(g, 'umbrella'); run(g, 90);
  assert.equal(g.room, 6); assert.equal(g.bonus, false);
  g = newGame(3, { room: 49 });
  assert.equal(g.bosses[0].kind, 'dragon');
  g.bosses = []; g.enemies = []; run(g, 370);
  assert.equal(g.phase, 'won');
});

test('Gleicher Startwert, gleiches Spiel; der Zustand ist reines JSON', () => {
  let a = newGame(42, { room: 8 }), b = newGame(42, { room: 8 });
  for (let i = 0; i < 1500; i++) {
    step(a, botInput(a)); step(b, botInput(b));
    if (i === 700) b = JSON.parse(JSON.stringify(b));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});

test('Der Bot schafft jeden Raum', () => {
  ROOMS[1] = real[1];
  const report = [];
  for (let room = 0; room < ROOMS.length; room++) {
    const times = [], hits = [];
    for (let seed = 1; seed <= 3; seed++) {
      const g = newGame(seed, { room });
      g.player.hearts = 999;
      let i = 0;
      for (; i < 60 * (ROOMS[room].boss ? 900 : 400) && g.phase === 'play'; i++) step(g, botInput(g));
      assert.notEqual(g.phase, 'play', `Raum ${room + 1}, Startwert ${seed}: nicht geschafft`);
      times.push(Math.round(i / 60)); hits.push(999 - g.player.hearts);
    }
    report.push(`Raum ${room + 1}: Sekunden ${times.join(' ')}, Treffer ${hits.join(' ')}`);
  }
  console.log(report.join('\n'));
});
