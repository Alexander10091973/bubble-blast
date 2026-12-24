// Blasen: fliegen, fangen, aufsteigen, verschmelzen, sich öffnen.
import { TILE, COLS, W, H, tileAt, flowAt } from './level.js';

export const FLY = 28, EMPTY_LIFE = 420, FULL_LIFE = 480, WARN = 150, MAX_IN = 5, MAX_EMPTY = 12, MAX_STREAM = 28;
const CEILING = 38;
/** So nah dürfen sich Mittelpunkte kommen (Anteil der Radien): SNUG stößt ab, unter LINKED gelten zwei Blasen als verhakt. */
const SNUG = 0.7, LINKED = 0.84;

export const radius = (b) => (b.in.length ? 13 + 2.7 * (b.in.length - 1) : 12);
export const bubble = (id, x, y, dir, far = false) => ({ id, x, y, vx: dir * (far ? 6.4 : 4.2), vy: 0, fly: far ? FLY + 10 : FLY, life: EMPTY_LIFE, in: [], t: 0, since: 0 });

export function stepBubble(b) {
  b.t++; b.since++; if (b.dip) b.dip--;
  if (b.fly > 0) {
    b.fly--; b.vx *= 0.95;
    const col = Math.floor((b.x + b.vx + Math.sign(b.vx) * 7) / TILE); // Mauern halten gepustete Blasen auf
    if (b.vx && col > 0 && col < COLS - 1 && tileAt(col, Math.floor(b.y / TILE)) === '#') b.vx = 0;
  } else {
    b.life--;
    const top = CEILING + (b.id % 3) * 4;
    const air = flowAt(b.x, b.y), sway = Math.sin((b.t + b.id * 40) / 45) * 0.12;
    const rise = air === 'v' ? 0.5 : air !== '^' ? sway : b.y > top ? -0.5 : 0.08;
    b.vy += (rise - b.vy) * 0.08;
    // oben treiben die Blasen langsam zur Mitte, dort finden sie zusammen
    const drift = air === '>' ? 0.55 : air === '<' ? -0.55 : air === '^' && b.y < top + 14 ? Math.sign(W / 2 - b.x) * 0.16 : sway;
    b.vx += (drift - b.vx) * 0.08;
  }
  b.x += b.vx; b.y += b.vy;
  if (b.y > H + 20) b.y -= H + 30; // von einer Strömung unten hinausgetragen
  const r = radius(b), lo = TILE + r, hi = W - TILE - r;
  if (b.x < lo || b.x > hi) { b.x = Math.max(lo, Math.min(hi, b.x)); b.vx = 0; }
}

/** Alle Blasen, die mit b direkt oder über andere verhakt sind, mit ihrem Abstand in Gliedern. Bloßes Berühren zählt nicht. */
export function linked(b, list) {
  const found = [], todo = [[b, 0]], open = new Set(list);
  open.delete(b);
  for (const [a, depth] of todo) for (const o of open) {
    if (Math.hypot(o.x - a.x, o.y - a.y) >= (radius(a) + radius(o)) * LINKED) continue;
    open.delete(o); found.push([o, depth + 1]); todo.push([o, depth + 1]);
  }
  return found;
}

/** Abstoßen, anziehen, verschmelzen. Ruft onMerge(b) für jede neue große Blase. */
export function mingle(list, onMerge, magnet = false) {
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.dead || a.fly) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (b.dead || b.fly) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, sum = radius(a) + radius(b);
      const fits = a.in.length > 0 && b.in.length > 0 && a.in.length + b.in.length <= MAX_IN;
      if (fits && d < sum * 0.92) {
        const share = b.in.length / (a.in.length + b.in.length);
        a.x += dx * share; a.y += dy * share;
        a.in.push(...b.in);
        a.life = Math.max(Math.min(a.life, b.life), 240); // etwas Zeit zum Hinlaufen bleibt immer
        a.since = 0;
        b.dead = true;
        onMerge(a);
      } else {
        const f = fits ? (magnet ? 0.9 : d < sum + 16 ? 0.12 : 0) : d < sum * SNUG ? -0.3 : 0;
        a.x += dx / d * f; a.y += dy / d * f; b.x -= dx / d * f; b.y -= dy / d * f;
      }
    }
  }
}
