// Geräusche, vollständig im Code erzeugt.
let ctx = null, out = null, on = true;

export function unlock() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (!out) { out = ctx.createGain(); out.gain.value = 0.22; out.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
/** Für die Musik: gemeinsamer Tonkontext, erst nach dem ersten Tippen vorhanden. */
export const context = () => ctx;
export const setSound = (v) => { on = v; };

function tone(from, to, len, { type = 'sine', vol = 1, at = 0 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + len + 0.02);
}
const chord = (notes, gap, opt) => notes.forEach((f, i) => tone(f, f, 0.22, { ...opt, at: i * gap }));

const SOUNDS = {
  jump: () => tone(260, 520, 0.12, { vol: 0.35 }),
  blow: () => tone(420, 250, 0.1, { vol: 0.3, type: 'triangle' }),
  hop: () => tone(330, 760, 0.14, { vol: 0.5 }),
  catch: () => tone(300, 900, 0.16, { vol: 0.6 }),
  merge: ({ n }) => { tone(200 + 60 * n, 500 + 90 * n, 0.25, { vol: 0.6 }); },
  burst: () => tone(900, 1500, 0.04, { vol: 0.25 }),
  pop: ({ n }) => { tone(700, 1600, 0.07, { vol: 0.9 }); chord([523, 659, 784, 1047, 1319].slice(0, n), 0.06, { vol: 0.5, type: 'triangle' }); },
  item: () => chord([988, 1319], 0.05, { vol: 0.35, type: 'triangle' }),
  water: () => tone(900, 200, 0.4, { vol: 0.5 }),
  spark: () => tone(1800, 200, 0.25, { vol: 0.4, type: 'sawtooth' }),
  tail: () => { tone(180, 720, 0.24, { vol: 0.45, type: 'sawtooth' }); },
  clink: () => tone(1900, 1300, 0.07, { vol: 0.22, type: 'triangle' }),
  strike: () => tone(1600, 90, 0.3, { vol: 0.4, type: 'sawtooth' }),
  fire: () => tone(200, 700, 0.3, { vol: 0.4, type: 'sawtooth' }),
  letter: () => chord([880, 1175, 1480], 0.06, { vol: 0.5, type: 'triangle' }),
  umbrella: () => tone(300, 1200, 0.6, { vol: 0.5 }),
  life: () => chord([659, 784, 1047, 1319], 0.09, { vol: 0.7, type: 'triangle' }),
  word: () => chord([523, 659, 784, 1047, 1319, 1568], 0.08, { vol: 0.7, type: 'triangle' }),
  rainAll: () => chord([784, 988, 1175, 1568], 0.08, { vol: 0.6, type: 'triangle' }),
  orderStep: () => chord([659, 880, 1319], 0.07, { vol: 0.6, type: 'triangle' }),
  orderFail: () => tone(300, 180, 0.3, { vol: 0.4, type: 'triangle' }),
  chest: () => chord([523, 784, 1047], 0.1, { vol: 0.6, type: 'triangle' }),
  chestOpen: () => chord([523, 659, 784, 1047, 1319, 1568, 2093], 0.07, { vol: 0.7, type: 'triangle' }),
  freed: () => tone(500, 120, 0.3, { vol: 0.5, type: 'sawtooth' }),
  dive: () => tone(900, 140, 0.45, { vol: 0.5, type: 'sawtooth' }),
  picked: () => chord([784, 1047], 0.08, { vol: 0.5, type: 'triangle' }),
  unleash: () => { tone(200, 1400, 0.35, { vol: 0.6, type: 'sawtooth' }); chord([523, 784, 1047, 1568], 0.06, { vol: 0.6, type: 'triangle' }); },
  overflow: () => { tone(180, 700, 0.4, { vol: 0.6, type: 'triangle' }); tone(700, 300, 0.25, { vol: 0.4, at: 0.3 }); },
  tubClean: () => chord([784, 988, 1175, 1568], 0.08, { vol: 0.6, type: 'triangle' }),
  hurry: () => chord([880, 660, 880, 660], 0.14, { vol: 0.6, type: 'square' }),
  foam: () => tone(500, 350, 0.05, { vol: 0.3 }),
  bossHeld: () => tone(200, 900, 0.5, { vol: 0.7 }),
  bossPop: () => { tone(150, 1400, 0.15, { vol: 1 }); chord([392, 523, 659, 784, 1047], 0.07, { vol: 0.6, type: 'triangle' }); },
  spit: () => tone(260, 130, 0.15, { vol: 0.4, type: 'square' }),
  flame: () => tone(700, 180, 0.35, { vol: 0.35, type: 'triangle' }),
  aim: () => tone(330, 440, 0.18, { vol: 0.35, type: 'square' }),
  fires: () => chord([392, 523, 659], 0.05, { vol: 0.5, type: 'sawtooth' }),
  fizzle: () => tone(300, 90, 0.12, { vol: 0.3, type: 'triangle' }),
  fireball: () => tone(240, 720, 0.16, { vol: 0.5, type: 'sawtooth' }),
  vanish: () => tone(1200, 200, 0.6, { vol: 0.4 }),
  fog: () => tone(180, 90, 0.5, { vol: 0.5, type: 'triangle' }),
  wind: () => { tone(220, 520, 0.5, { vol: 0.4, type: 'triangle' }); tone(300, 160, 0.7, { vol: 0.3, type: 'triangle', at: 0.4 }); },
  crack: () => { tone(1200, 300, 0.08, { vol: 0.6, type: 'square' }); tone(500, 900, 0.1, { vol: 0.4, at: 0.06 }); },
  steam: () => tone(1400, 300, 0.18, { vol: 0.35, type: 'sawtooth' }),
  sweep: () => tone(500, 1200, 0.12, { vol: 0.6, type: 'triangle' }),
  gift: () => chord([784, 988, 1175], 0.07, { vol: 0.3 }),
  power: () => chord([523, 784, 1047, 1568], 0.06, { vol: 0.6, type: 'triangle' }),
  powerEnd: () => tone(600, 300, 0.2, { vol: 0.3 }),
  lastOne: () => chord([520, 390, 660], 0.12, { vol: 0.5, type: 'sawtooth' }),
  escape: () => tone(500, 120, 0.3, { vol: 0.5, type: 'sawtooth' }),
  hurt: () => tone(320, 90, 0.35, { vol: 0.7, type: 'square' }),
  clear: () => chord([523, 659, 784, 1047], 0.1, { vol: 0.6, type: 'triangle' }),
  won: () => chord([523, 659, 784, 1047, 784, 1047, 1319], 0.12, { vol: 0.7, type: 'triangle' }),
  over: () => chord([392, 330, 262], 0.2, { vol: 0.6, type: 'triangle' }),
};
export function play(ev) { if (ctx && on && SOUNDS[ev.type]) SOUNDS[ev.type](ev); }
