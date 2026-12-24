// Der Klumpen: prallt durch den Raum und spuckt Krümel. Genug Blasen schäumen ihn ein,
// dann steckt er kurz in einer Riesenblase und man kann hineinspringen. Dreimal, dann ist er weg.
import { TILE, W, H } from './level.js';

export const FOAM_NEED = 14, BOSS_HELD = 420, SPIT_EVERY = 420;
export const bossRadius = (b) => 15 + b.stage * 3;
/** level 1: der Klumpen. level 2: der Rohrkönig, der auch noch Matsch spuckt. */
export const newBoss = (level = 1) => ({ level, shoot: 200, x: W * 0.7, y: 60, vx: -0.7, vy: 0.55, stage: 3, foam: 0, held: 0, cool: 0, spit: 240, t: 0 });

export function stepBoss(b, frozen) {
  b.t++;
  if (b.cool) b.cool--;
  if (b.held) { b.held--; b.y += (90 - b.y) * 0.01 + Math.sin(b.t / 20) * 0.15; if (!b.held) b.foam = FOAM_NEED / 2; return; }
  if (frozen) return;
  const r = bossRadius(b), v = 1 + (3 - b.stage) * 0.35;
  b.x += b.vx * v; b.y += b.vy * v;
  if (b.x < TILE + r) { b.x = TILE + r; b.vx = Math.abs(b.vx); }
  if (b.x > W - TILE - r) { b.x = W - TILE - r; b.vx = -Math.abs(b.vx); }
  if (b.y < r + 2) { b.y = r + 2; b.vy = Math.abs(b.vy); }
  if (b.y > H - TILE - r) { b.y = H - TILE - r; b.vy = -Math.abs(b.vy); }
  b.spit--; b.shoot--;
}
