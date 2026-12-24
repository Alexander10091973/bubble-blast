// Verhalten der Schmutzwesen. Ein neues Wesen braucht einen Eintrag in KINDS und ein Bild in art.js (BODY).
import { TILE, W, H, tileAt } from './level.js';
import { move, JUMP } from './physics.js';

export const EW = 15, EH = 16, EMBER_AIM = 40;

const being = (kind, id, x, dir, wait) => ({ id, kind, x, y: 6, vx: 0, vy: 0, dir, wait, angry: false, ground: false, t: 0, rest: kind === 'ember' ? 30 + (id * 37) % 100 : 30, ...(KINDS[kind].armor && { armor: true }) });
export const make = (kind, id, x, dir, wait = 0) => being(kind, id, x, dir, wait);
export const crumb = (...a) => make('crumb', ...a);

export function platformAbove(x, y) {
  const col = Math.floor(x / TILE), row = Math.round(y / TILE);
  for (let r = row - 1; r >= row - 3; r--) if (r > 0 && tileAt(col, r) !== ' ') return true;
  return false;
}

/* name, text: für die Hilfe. letter: Zeichen in den Raumkarten. armor: die erste Blase knackt nur den Panzer.
   step(e, player, rnd, above, spit): above = Spieler ist höher und erreichbar, spit(e) spuckt. */
export const KINDS = {
  crumb: { letter: 'K', name: 'Krümel', text: 'läuft herum und springt', step(e, player, rnd, above) { // läuft und springt gelegentlich hinauf
    if (e.ground) {
      if (above && rnd() < (e.angry ? 0.035 : 0.014)) e.vy = -JUMP;
      else if (rnd() < 0.004) e.dir *= -1;
    }
    const speed = e.angry ? 1.05 : 0.6;
    e.vx = e.dir * (e.ground || e.vy < 0 ? speed : speed * 0.6);
    walk(e);
  } },
  blot: { letter: 'B', name: 'Klecks', text: 'macht große Sätze auf dich zu', step(e, player, rnd, above) { // hockt, dann ein Satz in Richtung Spieler
    if (e.ground) {
      e.vx = 0;
      if (--e.rest <= 0) {
        if (rnd() < 0.75) e.dir = Math.sign(player.x - e.x) || e.dir;
        e.vy = above && rnd() < 0.6 ? -JUMP : -2.6 - rnd() * 0.8;
        e.vx = e.dir * (e.angry ? 1.5 : 1);
        e.rest = (e.angry ? 14 : 40) + Math.floor(rnd() * 30);
      }
    }
    walk(e);
  } },
  spitter: { letter: 'S', name: 'Spucker', text: 'bleibt stehen und spuckt Matsch, Blasen fangen ihn ab', step(e, player, rnd, above, spit) { // bleibt stehen, holt Luft und spuckt Matsch
    if (e.aim > 0) {
      e.vx = 0;
      if (--e.aim === 0) { spit(e); e.rest = (e.angry ? 80 : 150) + Math.floor(rnd() * 60); }
    } else {
      e.vx = e.dir * (e.angry ? 0.85 : 0.45);
      if (e.ground && --e.rest <= 0 && Math.abs(player.y - e.y) < 24) { e.dir = Math.sign(player.x - e.x) || 1; e.aim = 34; }
      else if (e.ground && above && rnd() < 0.008) e.vy = -JUMP;
    }
    walk(e);
  } },
  fluff: { letter: 'F', name: 'Fluse', text: 'fliegt schräg durch den Raum', step(e) { // schwebt schräg durch den Raum und prallt überall ab
    const v = e.angry ? 1.15 : 0.65, solid = (y) => tileAt(Math.floor(e.x / TILE), Math.floor(y / TILE)) !== ' ';
    e.up ??= 1;
    e.vx = e.dir * v; e.vy = -e.up * v * 0.8;
    e.x += e.vx;
    if (e.x < TILE + EW / 2) { e.x = TILE + EW / 2; e.dir = 1; }
    const wall = Math.floor((e.x + e.dir * EW / 2) / TILE);
    if (tileAt(wall, Math.floor((e.y - EH / 2) / TILE)) === '#') { e.dir *= -1; e.x += e.dir * v; }
    if (e.x > W - TILE - EW / 2) { e.x = W - TILE - EW / 2; e.dir = -1; }
    const edge = (y) => (e.up > 0 ? y - EH : y), y = e.y + e.vy;
    if (y < EH + 6) e.up = -1;
    else if (y > H - 4) e.up = 1;
    else if (solid(edge(y)) && !solid(edge(e.y))) e.up *= -1;
    else e.y = y;
  } },
  ember: { letter: 'G', name: 'Glutkopf', text: 'lodert auf und lässt eine Flamme fallen, die durch alles hindurchgeht', step(e, player, rnd, above, spit) {
    if (e.aim > 0) {
      e.vx = 0;
      if (--e.aim === 0) { spit(e); e.rest = (e.angry ? 70 : 150) + Math.floor(rnd() * 60); }
    } else {
      e.vx = e.dir * (e.angry ? 0.9 : 0.5);
      if (e.ground && --e.rest <= 0) e.aim = EMBER_AIM;
      else if (e.ground && above && rnd() < 0.01) e.vy = -JUMP;
    }
    walk(e);
  } },
  shell: { letter: 'P', armor: true, name: 'Panzerling', text: 'braucht zwei Blasen: Die erste knackt den Panzer, die zweite fängt ihn', step(e, player, rnd, above) {
    if (e.stun > 0) { e.stun--; e.vx *= 0.85; walk(e); return; }
    if (e.ground) {
      if (above && rnd() < (e.angry ? 0.03 : 0.01)) e.vy = -JUMP;
      else if (rnd() < 0.004) e.dir *= -1;
    }
    e.vx = e.dir * (e.angry ? 0.95 : e.armor ? 0.45 : 0.7);
    walk(e);
  } },
};
function walk(e) {
  move(e, EW, EH);
  if (e.hitWall) { e.dir *= -1; e.vx *= -1; }
}

export function stepEnemy(e, player, rnd, spit) {
  if (e.wait > 0) { e.wait--; return; }
  e.t++;
  KINDS[e.kind].step(e, player, rnd, e.y - player.y > 20 && platformAbove(e.x, e.y), spit);
}
