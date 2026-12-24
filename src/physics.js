// Laufen, Fallen, Landen. x = Mitte, y = Füße.
import { TILE, COLS, H, tileAt } from './level.js';

export const GRAVITY = 0.19, MAX_FALL = 3;
export const JUMP = 4.55; // reicht gut drei Felder hoch

export function move(e, w, h) {
  // waagerecht: nur Wände halten auf
  e.hitWall = false;
  let x = e.x + e.vx;
  const side = Math.sign(e.vx);
  if (side) {
    const col = Math.floor((x + side * w / 2) / TILE), was = Math.floor((e.x + side * w / 2) / TILE);
    for (const y of [e.y - 2, e.y - h + 2]) {
      const row = Math.floor(y / TILE);
      if (tileAt(col, row) !== '#') continue;
      // von unten in eine Mauer gesprungen: hindurch statt steckenbleiben (die Außenwand hält immer)
      if (col === was && col > 0 && col < COLS - 1) continue;
      x = side > 0 ? col * TILE - w / 2 - 0.01 : (col + 1) * TILE + w / 2;
      e.hitWall = true;
      break;
    }
  }
  e.x = x;

  // senkrecht: gelandet wird nur von oben
  e.vy = Math.min(e.vy + GRAVITY, MAX_FALL);
  const y = e.y + e.vy;
  e.ground = false;
  if (e.vy >= 0) {
    const row = Math.floor(y / TILE), top = row * TILE;
    if (e.y <= top && row >= 0) {
      for (const cx of [e.x - w / 2 + 1, e.x + w / 2 - 1]) {
        const col = Math.floor(cx / TILE);
        if (tileAt(col, row) !== ' ' && tileAt(col, row - 1) !== '#') e.ground = true; // mitten in einer Mauer steht man nicht
      }
      if (e.ground) { e.y = top; e.vy = 0; return; }
    }
  }
  e.y = y;
  if (e.y > H + h) e.y -= H + h; // unten hinaus, oben hinein
  if (e.y < h + 4 && e.vy < 0) { e.y = Math.min(e.y - e.vy, h + 4); e.vy = 0; } // Decke: niemand springt aus dem Bild
}
