// Eigene Melodie, im Code komponiert und gespielt. tempo() zieht an, wenn es brenzlig wird.
import { context } from './audio.js';

const BPM = 126;
// Achtelnoten als Halbtöne über C5; . = Pause, - = Ton halten. Acht Takte Strophe, acht Takte Refrain.
const LEAD = `
4 . 7 . 9 7 4 .   5 . 9 . 12 - 9 .   7 . 4 . 2 4 7 .   2 - - . 7 . . .
4 . 7 . 9 7 4 .   5 9 12 . 14 - 12 .   11 . 7 . 9 11 14 .   12 - - . . . . .
16 - 12 . 9 . 12 .   14 - 11 . 7 . 11 .   12 - 9 . 5 . 9 .   11 9 7 5 7 - . .
16 - 12 . 9 . 12 .   14 - 11 . 7 . 14 .   12 9 5 9 11 7 11 14   12 - 7 . 12 - . .`.trim().split(/\s+/);
// Grundton je Takt (Halbtöne über C) und Dur/Moll
const CHORDS = [[0, 4], [5, 4], [0, 4], [7, 4], [0, 4], [5, 4], [7, 4], [0, 4], [9, 3], [7, 4], [5, 4], [7, 4], [9, 3], [7, 4], [5, 4], [0, 4]];

let bus = null, timer = 0, next = 0, pos = 0, speed = 1;
export const tempo = (v) => { speed = v; };
const hz = (n) => 523.25 * 2 ** (n / 12);

function note(ctx, f, t, len, type, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.02);
}

function schedule() { // etwas im Voraus planen, damit nichts stolpert
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  if (!bus) { bus = ctx.createGain(); bus.gain.value = 0.07; bus.connect(ctx.destination); }
  if (next < ctx.currentTime) next = ctx.currentTime + 0.06;
  while (next < ctx.currentTime + 0.18) {
    const d = 60 / BPM / 2 / speed, i = pos % LEAD.length, [root, third] = CHORDS[Math.floor(i / 8)], beat = i % 8;
    if (/\d/.test(LEAD[i])) {
      let hold = 1; while (LEAD[i + hold] === '-') hold++;
      note(ctx, hz(+LEAD[i]), next, d * hold * 0.95, 'triangle', 1);
      note(ctx, hz(+LEAD[i] + 12), next, d * hold * 0.5, 'sine', 0.25);
    }
    if (beat % 4 === 0) note(ctx, hz(root - 36 + (beat ? 7 : 0)), next, d * 1.7, 'triangle', 1.3);
    if (beat % 2) for (const n of [root - 12, root - 12 + third, root - 5]) note(ctx, hz(n), next, d * 0.55, 'square', 0.12);
    next += d; pos++;
  }
}
export function setMusic(on) {
  clearInterval(timer); timer = 0;
  if (on) timer = setInterval(schedule, 40);
}
