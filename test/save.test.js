import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step } from '../src/game.js';
import { botInput } from '../src/bot.js';
import { keepGame, keptGame, reach, reachedWorld } from '../src/save.js';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
const played = () => { const g = newGame(3, { room: 6, score: 4000, letters: 'SA', lives: 1 }); for (let i = 0; i < 300; i++) step(g, botInput(g)); g.player.hearts = 2; return g; };

test('Unterbrochene Partie geht genau so weiter, auch mehrmals', () => {
  assert.equal(keptGame(), null);
  const g = played();
  keepGame(g);
  const a = keptGame(), b = keptGame();
  assert.deepEqual([a.room, a.score, a.letters, a.player.hearts, a.enemies.length], [6, g.score, g.letters, 2, g.enemies.length]);
  for (let i = 0; i < 200; i++) { step(g, botInput(g)); step(a, botInput(a)); }
  assert.deepEqual(a, g);
  assert.equal(b.tick, 300);
});

test('Wer stirbt oder gewinnt, verliert den Spielstand', () => {
  for (const phase of ['over', 'won']) {
    const g = played(); keepGame(g); assert.ok(keptGame());
    g.phase = phase; keepGame(g);
    assert.equal(keptGame(), null);
  }
});

test('Die aufgehobene Kraft bleibt erhalten, auch nach einem Update', () => {
  const g = played(); g.held = 'fire'; keepGame(g);
  assert.equal(keptGame().held, 'fire');
  const [[key, text]] = mem;
  mem.set(key, JSON.stringify({ ...JSON.parse(text), app: '0.0.1' }));
  assert.equal(keptGame().held, 'fire');
});

test('Nach einem Update beginnt der laufende Raum neu, Unsinn wird verworfen', () => {
  keepGame(played());
  const [[key, text]] = mem;
  mem.set(key, JSON.stringify({ ...JSON.parse(text), app: '0.0.1' }));
  const g = keptGame();
  assert.deepEqual([g.room, g.score, g.tick, g.player.hearts], [6, 4000, 0, 2]);
  for (const bad of ['', 'x', '{}', 'null', '{"game":{"room":99}}']) { mem.set(key, bad); assert.equal(keptGame(), null); }
});

test('Startpunkte: jede erreichte Welt bleibt, auch nach einer Niederlage', () => {
  mem.clear();
  assert.equal(reachedWorld(), 0);
  assert.equal(reach(9), false); // Raum 10 gehört noch zur ersten Welt
  assert.equal(reach(20), true); assert.equal(reachedWorld(), 2);
  assert.equal(reach(25), false); assert.equal(reach(0), false); assert.equal(reach(50), false);
  const g = played(); g.phase = 'over'; keepGame(g);
  assert.deepEqual([keptGame(), reachedWorld()], [null, 2]);
  for (const bad of ['', 'x', '-3', '99']) { mem.set('bubble-crush.world', bad); assert.ok(reachedWorld() >= 0 && reachedWorld() <= 4); }
});
