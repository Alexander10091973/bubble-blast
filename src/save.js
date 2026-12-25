// Unterbrochene Partie: Es gibt genau einen Spielstand. Wer alle Herzen verliert oder gewinnt, beginnt neu,
// wahlweise am Anfang jeder Welt, die er schon erreicht hat (Startpunkte: Raum 1, 11, 21, 31, 41).
import { newGame, VERSION } from './game.js';
import { ROOMS, PER_WORLD } from './level.js';
import { APP_VERSION } from './install.js';

const KEY = 'bubble-crush.game', WORLD = 'bubble-crush.world';

/** Höchste erreichte Welt, 0 = nur die erste. */
export function reachedWorld() {
  try { return Math.max(0, Math.min(ROOMS.length / PER_WORLD - 1, Math.floor(Number(localStorage.getItem(WORLD))) || 0)); } catch { return 0; }
}
/** Raum (ab 0) erreicht: true, wenn damit ein neuer Startpunkt dazukommt. */
export function reach(room) {
  const world = Math.floor(room / PER_WORLD);
  if (!ROOMS[room] || world <= reachedWorld()) return false;
  try { localStorage.setItem(WORLD, world); return true; } catch { return false; }
}

/** Partie sichern; eine beendete Partie löscht den Spielstand. */
export function keepGame(g) {
  try {
    if (g.phase === 'over' || g.phase === 'won') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ app: APP_VERSION, game: { ...g, events: [] } }));
  } catch { /* kein Speicher: dann eben ohne Spielstand */ }
}

/** Gesicherte Partie oder null. Nach einem Update können Räume anders aussehen, dann beginnt der laufende Raum neu. */
export function keptGame() {
  try {
    const { app, game: g } = JSON.parse(localStorage.getItem(KEY));
    if (!ROOMS[g.room] || !(g.player.hearts > 0) || g.phase === 'over' || g.phase === 'won') return null;
    if (app === APP_VERSION && g.v === VERSION) return g;
    return newGame(Date.now(), { ...g.entry, hearts: g.player.hearts, held: g.held || g.entry.held, god: false });
  } catch { return null; }
}
