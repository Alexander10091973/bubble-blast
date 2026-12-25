import test from 'node:test';
import assert from 'node:assert/strict';
import { padAt } from '../src/input.js';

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
