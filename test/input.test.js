import test from 'node:test';
import assert from 'node:assert/strict';
import { padAt, placePads, placeBar } from '../src/input.js';

test('Touch: Knöpfe zählen bis zum Rand, daneben ist neutral', () => {
  const jump = { x: 328, y: 700, r: 46 }, blow = { x: 232, y: 714, r: 38 }; // hochkant, 390 breit
  const at = (x, y, now) => padAt(x, y, jump, blow, now);
  assert.equal(at(328, 700), 'jump'); assert.equal(at(290, 690), 'jump');
  assert.equal(at(232, 714), 'blow');
  assert.equal(at(328, 746), 'jump'); assert.equal(at(194, 714), 'blow'); // genau am Rand
  for (const [x, y] of [[276, 707], [328, 750], [232, 756], [190, 714], [300, 400]]) assert.equal(at(x, y), 'none', `${x},${y} liegt daneben`);
  // liegt der Finger schon, darf er wandern, ohne dass etwas anderes ausgelöst wird
  assert.equal(at(276, 640, 'blow'), 'blow'); assert.equal(at(328, 765, 'jump'), 'jump'); assert.equal(at(328, 700, 'blow'), 'jump');
});

test('Touch: In keinem Format und keiner Größe überlappen sich die Knöpfe', () => {
  const sizes = [[320, 480], [360, 560], [360, 660], [390, 800], [412, 915], [600, 900], [768, 1024]];
  for (const swap of [false, true]) for (let k = 0.8; k <= 1.41; k += 0.1) for (const [a, b] of sizes) for (const portrait of [true, false]) {
    const [w, h] = portrait ? [a, b] : [b, a], s = portrait ? Math.min(w / 302, (h - 52 - 190 * k) / 240) : Math.min(w / 320, h / 240);
    const p = placePads({ w, h, k, portrait, under: 52 + 240 * s, side: portrait ? 0 : (w - 320 * s) / 2, swap });
    const all = [p.jump, p.blow, p.stick, p.power, { x: w - 33, y: 29, r: 23 }], name = `${w}x${h} Größe ${k.toFixed(1)} ${swap ? 'getauscht' : ''}`;
    all.forEach((q, i) => {
      assert.ok(q.x - q.r >= 0 && q.x + q.r <= w && q.y + q.r <= h, `${name}: Knopf ${i} ragt hinaus`);
      for (const o of all.slice(i + 1)) assert.ok(Math.hypot(q.x - o.x, q.y - o.y) >= q.r + o.r + 6, `${name}: zu nah`);
    });
    assert.ok(p.k > k * 0.75, `${name}: nur noch ${p.k.toFixed(2)}`);
    assert.equal(padAt(p.stick.x, p.stick.y, p.jump, p.blow), 'none');
  }
});

test('Farbreihenfolge: findet neben dem Spielfeld einen Platz, der keinen Knopf berührt', () => {
  const size = { width: 109, height: 24 };
  for (const [w, h] of [[360, 597], [360, 644], [390, 800], [412, 915]]) for (const k of [0.8, 1, 1.2, 1.4]) {
    const under = 52 + 240 * Math.min(w / 302, (h - 52 - 190 * k) / 240), p = placePads({ w, h, k, portrait: true, under }), pads = [p.jump, p.blow, p.stick];
    const bar = placeBar({ w, h, portrait: true, under, ...size, pads });
    assert.ok(bar && bar.y - 12 * bar.k >= under, `${w}x${h} Größe ${k}`);
    for (const q of pads) assert.ok(Math.hypot(Math.max(0, Math.abs(q.x - bar.x) - 54 * bar.k), Math.max(0, Math.abs(q.y - bar.y) - 12 * bar.k)) >= q.r);
  }
  assert.equal(placeBar({ w: 640, h: 480, portrait: false, side: 0, ...size, pads: [] }), null);
  const pc = placeBar({ w: 1280, h: 720, portrait: false, side: 160, ...size, pads: [] });
  assert.ok(pc.x - 55 * pc.k >= 1120 && pc.x + 55 * pc.k <= 1280);
});
