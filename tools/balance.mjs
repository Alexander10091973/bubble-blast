// Balance-Test: spielt Räume wie ein geübter, aber langsamer Mensch und zählt Treffer.
//   node tools/balance.mjs [Räume, z. B. 21-30,50] [Versuche]
//   HELD=fire node tools/balance.mjs 20  startet mit einer aufgehobenen Kraft (paws, spring, reach, fire)
// Der Spieler sieht alles erst nach REACT Schritten, hält jede Entscheidung mindestens HOLD Schritte und kennt keinen Zufall im Voraus.
import { newGame, step, NO_INPUT } from '../src/game.js';
import { botInput } from '../src/bot.js';
import { ROOMS } from '../src/level.js';

const REACT = +(process.env.REACT ?? 16), HOLD = 8, LOOK = 50;
const PLANS = [null];
for (const d of [0, -1, 1]) for (const j of [0, 1]) for (const b of [0, 1]) PLANS.push({ ...NO_INPUT, left: d < 0, right: d > 0, jump: !!j, blow: !!b });
const press = (g, plan, i) => (plan ? { ...plan, jumpEdge: plan.jump && i % 12 === 0 } : botInput(g));

/** Wie lange geht dieser Plan gut? Der laufende Plan wirkt noch bis zur Reaktion weiter. */
function survives(g, now, plan) {
  const s = structuredClone(g), hearts = s.player.hearts;
  s.seed = Math.floor(Math.random() * 4e9);
  for (let i = 0; i < REACT + LOOK; i++) {
    step(s, i < REACT ? press(s, now, i + 1) : press(s, i < REACT + 24 ? plan : null, i - REACT));
    if (s.player.hearts < hearts) return i;
  }
  return 999;
}

export function play(room, seed, limit = 600) {
  const g = newGame(seed, { room: room - 1, held: process.env.HELD }), hits = [];
  g.player.hearts = 999;
  let plan = null, since = 0, i = 0;
  const queue = [];
  for (; i < 60 * limit && g.room === room - 1 && !g.bonus && g.phase !== 'won'; i++) {
    if (i % HOLD === 0) {
      let best = null, long = -1;
      for (const p of PLANS) { const t = survives(g, plan, p); if (t > long) { long = t; best = p; } if (t === 999) break; }
      queue.push([i + REACT, best]);
    }
    if (queue[0]?.[0] <= i) { const next = queue.shift()[1]; if (next !== plan) { plan = next; since = 0; } }
    const before = g.player.hearts, act = g.bosses.map((b) => b.act).join('');
    step(g, press(g, plan, since++));
    if (g.player.hearts < before) hits.push(act || (g.balls.length ? 'geschoss' : 'berührt'));
  }
  return { sec: Math.round(i / 60), hits, done: g.room !== room - 1 || g.bonus || g.phase === 'won', score: g.score };
}

if (process.argv[1]?.endsWith('balance.mjs')) {
  const rooms = (process.argv[2] ?? `1-${ROOMS.length}`).split(',').flatMap((r) => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
  const tries = +(process.argv[3] ?? 3);
  let sum = 0, points = 0;
  for (const room of rooms) {
    const out = Array.from({ length: tries }, (_, i) => play(room, i + 1)), n = out.reduce((s, o) => s + o.hits.length, 0) / tries;
    sum += n; points += out.reduce((s, o) => s + o.score, 0) / tries;
    console.log(`Raum ${room} ${ROOMS[room - 1].name}: ${n.toFixed(1)} Treffer, ${out.map((o) => `${o.sec}s${o.done ? '' : ' offen'}`).join(' ')}${n ? `  ${out.flatMap((o) => o.hits).slice(0, 12).join(' ')}` : ''}`);
  }
  console.log(`Zusammen ${sum.toFixed(1)} Treffer, ${Math.round(points)} Punkte`);
}
