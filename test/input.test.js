import test from 'node:test';
import assert from 'node:assert/strict';
import { padAt } from '../src/input.js';

test('Touch: Springen nur auf seinem Knopf, Pusten auch knapp daneben', () => {
  const jump = { x: 328, y: 700, r: 46 }, blow = { x: 232, y: 714, r: 38 }; // hochkant, 390 breit
  const at = (x, y, now) => padAt(x, y, jump, blow, now);
  assert.equal(at(328, 700), 'jump'); assert.equal(at(290, 690), 'jump');
  assert.equal(at(232, 714), 'blow');
  for (const [x, y] of [[276, 712], [232, 760], [200, 690], [262, 670]]) assert.equal(at(x, y), 'blow', `${x},${y} knapp neben Pusten`);
  for (const [x, y] of [[328, 760], [385, 740], [370, 640], [300, 400]]) assert.notEqual(at(x, y), 'jump', `${x},${y} neben Springen`);
  assert.equal(at(300, 400), 'none');
  // liegt der Finger schon, darf er wandern, ohne dass etwas anderes ausgelöst wird
  assert.equal(at(276, 640, 'blow'), 'blow'); assert.equal(at(328, 765, 'jump'), 'jump'); assert.equal(at(328, 700, 'blow'), 'jump');
});
