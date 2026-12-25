// Einfacher Mitspieler: spielt im Titelbild vor und prüft in den Tests, ob der Raum schaffbar ist.
import { TILE, COLS, W, roomOf, useRoom, tileAt } from './level.js';
import { fireLine } from './game.js';

/** Steht zwischen zwei Stellen auf dieser Höhe eine Mauer? */
function walled(x0, x1, y) {
  const a = Math.floor(Math.min(x0, x1) / TILE), b = Math.floor(Math.max(x0, x1) / TILE), row = Math.floor((y - 8) / TILE);
  for (let c = a; c <= b; c++) if (tileAt(c, row) === '#') return true;
  return false;
}

/** Hier lohnt ein Sprung: beide Füße kämen auf einer Plattform an, nicht in einer Mauer. */
function canClimb(x, y) {
  const row = Math.round(y / TILE), fits = (cx, r) => tileAt(Math.floor(cx / TILE), r) !== ' ' && tileAt(Math.floor(cx / TILE), r - 1) !== '#';
  for (let r = row - 1; r >= row - 3; r--) if (r > 0 && fits(x - 6, r) && fits(x + 6, r)) return true;
  return false;
}

/** Gibt es auf dieser Höhe irgendwo eine Plattform in Sprungweite? */
const ladder = (y) => Array.from({ length: COLS - 2 }, (_, i) => (i + 1) * TILE + 8).some((x) => canClimb(x, y));

const ready = (g) => { const line = fireLine(g); return line.free && !line.blind; }; // Feuer aufsparen, bis man ihn sieht
export function botInput(g) {
  useRoom(roomOf(g));
  const p = g.player, out = { left: false, right: false, jump: !g.player.ground, blow: false, jumpEdge: false, blowEdge: false, auto: false };
  if (g.choosing) return { ...out, pick: 'reach' };
  if (g.held && g.bosses.length) out.powerEdge = true;
  const go = (d) => { if (d > 0) out.right = true; else if (d < 0) out.left = true; };
  const near = (list, dy) => list.reduce((best, q) => {
    const d = Math.abs(q.x - p.x) + 1.6 * Math.abs(q.y + dy - p.y);
    return !best || d < best.d ? { q, d } : best;
  }, null)?.q;

  const turn = g.order && !g.order.failed ? g.order.kinds[g.order.at] : null, mine = (e) => !turn || e.kind === turn; // Farbaufgabe: nur, wer dran ist
  const free = g.enemies.filter((e) => !e.wait && mine(e));
  const full = g.bubbles.filter((b) => b.in.length && b.in.every(mine));
  const boss = g.bosses.find((b) => b.held) ?? near(g.bosses, 0);
  if (boss && !boss.held && Math.abs(boss.y - p.y) < 34 && Math.abs(boss.x - p.x) < 95) { // Klumpen einschäumen
    const d = Math.sign(boss.x - p.x) || 1;
    if (p.dir !== d && !p.fire) go(d); else out.blow = !p.fire || ready(g);
    if (Math.abs(boss.x - p.x) < 40) { out.left = out.right = false; go(-d); }
    return out;
  }
  const close = near(free, 0);
  if (close && Math.abs(close.y - p.y) < 12 && Math.abs(close.x - p.x) < 70 && !walled(close.x, p.x, p.y)) { // Krümel vor der Nase
    const d = Math.sign(close.x - p.x) || 1;
    if (p.dir !== d) go(d);
    out.blow = p.dir === d;
    if (Math.abs(close.x - p.x) < 24) { out.left = out.right = false; go(-d); out.blow = false; if (p.ground && g.tick % 9 === 0) out.jumpEdge = out.jump = true; }
    return out;
  }
  const urgent = full.filter((b) => b.life < 260);
  const gift = !urgent.length && near(g.gifts, 0);
  const word = !urgent.length && near(g.bubbles.filter((b) => b.letter), 0);
  const goal = (boss?.held && { ...boss, in: true }) || gift || boss || (free.length || full.length ? null : word) || near(urgent.length || !free.length ? (full.length ? full : g.items) : free, 0);
  if (!goal) return out;
  if (boss && !boss.held) out.blow = p.fire ? ready(g) : g.tick % 24 < 12; // Blasen steigen auf und treffen auch von unten
  const dx = goal.x - p.x, up = p.y - goal.y;
  if (goal.in && Math.abs(dx) < 14 && up < 72 && up > 0) { if (p.ground && g.tick % 6 === 0) out.jumpEdge = out.jump = true; go(Math.abs(dx) > 3 ? dx : 0); return out; }
  if (roomOf(g).nests && p.ground && Math.abs(up) <= 34 && (p.hitWall || tileAt(Math.floor((p.x + (Math.sign(dx) || 1) * 10) / TILE), Math.round(p.y / TILE)) === ' ')) { go(Math.abs(dx) > 3 ? dx : 0); if (g.tick % 6 === 0) out.jumpEdge = out.jump = true; return out; }
  if (roomOf(g).climb) { // Nester: an der Außenwand auf eigenen Blasen hinauf, dann über den Rand hinein
    const wall = p.x < W / 2 ? -1 : 1, edge = (wall < 0 ? p.x : W - p.x) - TILE, hop = () => { if (g.tick % 6 === 0) out.jumpEdge = out.jump = true; };
    if (!p.ground && edge < 12 && p.y > Math.max(goal.y - 20, 40)) { go(wall); out.blow = true; return out; }
    if (p.ground && up > 20 && !ladder(p.y)) { go(wall); if (edge < 9) { out.blow = true; hop(); } else if (p.hitWall) hop(); return out; }
    if (p.ground && Math.abs(up) <= 20 && (p.hitWall || tileAt(Math.floor((p.x + p.dir * 10) / TILE), Math.round(p.y / TILE)) === ' ')) { go(Math.abs(dx) > 3 ? dx : 0); hop(); return out; }
  }
  if (!p.ground) { go(Math.abs(dx) > 4 ? dx : 0); return out; }
  if (up > 20) { // hinauf: zur nächsten Stelle mit Plattform darüber
    if (canClimb(p.x, p.y)) { if (g.tick % 6 === 0) out.jumpEdge = out.jump = true; return out; }
    let best = null;
    for (let c = 1; c < COLS - 1; c++) {
      const x = c * TILE + 8;
      if (canClimb(x, p.y) && (best === null || Math.abs(x - p.x) < Math.abs(best - p.x))) best = x;
    }
    go((best ?? goal.x) - p.x);
  } else if (up < -12) go(p.dir); // hinunter: weiterlaufen bis zur Kante
  else go(Math.abs(dx) > 3 ? dx : 0);
  if (p.hitWall && walled(p.x, p.x + p.dir * 14, p.y) && p.x > 40 && p.x < 280) out.jumpEdge = out.jump = g.tick % 6 === 0; // über die Mauer
  else if (p.hitWall) { out.left = out.right = false; go(-p.dir); }
  return out;
}
