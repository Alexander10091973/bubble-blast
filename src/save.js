// Unterbrochene Partie: Es gibt genau einen Spielstand. Wer alle Herzen verliert oder gewinnt, beginnt wieder in Raum 1.
import { newGame, VERSION, HEARTS } from './game.js';
import { ROOMS } from './level.js';
import { APP_VERSION } from './install.js';

const KEY = 'bubble-crush.game';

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
    const fresh = newGame(Date.now(), { ...g.entry, god: false });
    fresh.player.hearts = Math.max(HEARTS, g.player.hearts);
    return fresh;
  } catch { return null; }
}
