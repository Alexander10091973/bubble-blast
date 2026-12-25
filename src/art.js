// Grafik, vollständig gezeichnet. Alle Maße in Spieleinheiten (Raum: 320 x 240).
import { TILE, COLS, ROWS, W, H, tileAt, useRoom } from './level.js';
import { radius, WARN } from './bubbles.js';
import { EMBER_AIM } from './enemies.js';

export const TAU = Math.PI * 2;
const SIZE = 1.36; // Figuren und Gegenstände, größer als ihr Zeichenmaß
export const C = { cream: '#fff6df', ink: '#2b1645', coral: '#ff5a5f', fur: '#a5602f', furDark: '#74401f', belly: '#ffe2b5' };
const RAINBOW = ['#ff4f6d', '#ff9a2e', '#ffd93b', '#4fd35f', '#35b6ff', '#a062ff'];
export const oval = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
export const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const line = (g, color, width, pts) => { g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

/** Farben je Raum: Himmel oben/unten, Hintergrundformen, Kacheln, Plattform, Fläche neben dem Spielfeld. */
const LOOKS = [
  { sky: ['#4fd6ff', '#c9fff0'], far: ['#8be6f7', '#a9f0f2', '#6fd6ee'], tile: ['#ff5f9e', '#ff86b7'], plat: ['#ff9226', '#ffc061'], side: '#b51f66' },
  { sky: ['#ffd24a', '#fff3b8'], far: ['#ffe27d', '#ffec9f', '#ffc93a'], tile: ['#12b5ab', '#3fd4c6'], plat: ['#8a4dff', '#b48cff'], side: '#08737a' },
  { sky: ['#ff9ad0', '#ffe3f4'], far: ['#ffb9de', '#ffcfe9', '#ff8ac6'], tile: ['#2f7dff', '#62a2ff'], plat: ['#2fbf5a', '#74e08c'], side: '#2350b8' },
  { sky: ['#a78bff', '#e2dcff'], far: ['#bfa9ff', '#cfbfff', '#9a7bfb'], tile: ['#ff8a1f', '#ffab55'], plat: ['#ff4f8b', '#ff8fb5'], side: '#c8500a' },
  { sky: ['#ffa05c', '#ffe9a8'], far: ['#ffbb7d', '#ffcb95', '#ff9550'], tile: ['#8246e0', '#a271f2'], plat: ['#14b0c4', '#63dbe6'], side: '#5a2aa8' },
  { sky: ['#8fe35a', '#eaffb8'], far: ['#abeb7c', '#c0f297', '#7cd847'], tile: ['#e83fb0', '#ff74cb'], plat: ['#ff7a1a', '#ffb066'], side: '#9b1d78' },
  { sky: ['#37b9ff', '#d6f6ff'], far: ['#7dd2ff', '#9fe0ff', '#55c1fb'], tile: ['#7cc614', '#a3e03c'], plat: ['#ff5a3c', '#ff9a80'], side: '#3f7d0a' },
  { sky: ['#ff8fa0', '#ffeccb'], far: ['#ffaeb4', '#ffc4c2', '#ff9ca9'], tile: ['#ffae00', '#ffc94a'], plat: ['#2f7dff', '#7db0ff'], side: '#b06000' },
  // Kesselhaus: Glut und Kupfer
  { sky: ['#ff7a59', '#ffd9a0'], far: ['#ff9f78', '#ffb48c', '#f0683f'], tile: ['#3454d1', '#5f7bea'], plat: ['#12a89d', '#5fdccf'], side: '#22388f' },
  { sky: ['#ffc13b', '#fff0c2'], far: ['#ffd677', '#ffe29a', '#f7ad1e'], tile: ['#d63384', '#f062a6'], plat: ['#3f6fe8', '#86a8ff'], side: '#8f1d56' },
  { sky: ['#5fd6c0', '#e0ffe9'], far: ['#8be5d3', '#a8efdf', '#45c4ad'], tile: ['#f2622e', '#ff8f5e'], plat: ['#7a45e0', '#ab85f7'], side: '#a83a10' },
  // Spukwäscherei: Mondnacht
  { sky: ['#4a3fb5', '#b79cf5'], far: ['#6d5fd0', '#8576dc', '#5a4cc4'], tile: ['#19b5a5', '#4fd6c8'], plat: ['#ff6fb0', '#ffa9d0'], side: '#0b665f' },
  { sky: ['#2f5fc4', '#a5d4ff'], far: ['#4f7ed8', '#6b97e4', '#3f6dcb'], tile: ['#ff9a1f', '#ffbe5c'], plat: ['#7ad03a', '#b2ec7c'], side: '#a85a00' },
  { sky: ['#7a3fae', '#f3b0e6'], far: ['#9a5fc8', '#ae78d6', '#8a4fbb'], tile: ['#2f8fff', '#6cb3ff'], plat: ['#ffc21a', '#ffe07a'], side: '#1a55a8' },
  // Drachentempel: Rot, Gold und Jade
  { sky: ['#ffb7a0', '#fff1cf'], far: ['#ff9c85', '#ffc7ae', '#f08068'], tile: ['#c9252d', '#e8545a'], plat: ['#f0a818', '#ffd362'], side: '#7f1218' },
  { sky: ['#86e0b8', '#f1ffd9'], far: ['#a6ebca', '#bff3da', '#66cda0'], tile: ['#e0a100', '#f7c843'], plat: ['#d8343c', '#f77c80'], side: '#8a6200' },
  { sky: ['#8fc8ff', '#ffe6f2'], far: ['#ffb3cf', '#ffc9dd', '#f593b8'], tile: ['#0f9b6c', '#43c296'], plat: ['#d8343c', '#f77c80'], side: '#075f41' },
];
export const lookOf = (room) => LOOKS[room.look[0]];

const BACK = {
  kettle(g, [a, b, c]) {
    g.fillStyle = c; box(g, 124, 104, 72, 126, 30); g.fillRect(150, 0, 20, 110);
    g.fillStyle = b; box(g, 131, 110, 22, 112, 11); g.fillRect(154, 0, 6, 108);
    g.fillStyle = a; g.fillRect(124, 140, 72, 5); g.fillRect(124, 194, 72, 5);
    for (const x of [52, 220]) { g.fillStyle = C.cream; g.beginPath(); g.roundRect(x, 16, 48, 64, [24, 24, 4, 4]); g.fill(); g.fillStyle = '#ffef9e'; g.beginPath(); g.roundRect(x + 4, 20, 40, 56, [20, 20, 2, 2]); g.fill(); g.fillStyle = C.cream; g.fillRect(x + 22, 18, 4, 60); g.fillRect(x + 2, 46, 44, 4); }
  },
  washers(g, [a, b, c]) {
    for (const [x, y] of [[30, 142], [122, 142], [214, 142], [76, 50], [168, 50]]) {
      g.fillStyle = b; box(g, x, y, 76, 82, 9); g.fillStyle = c; box(g, x, y, 76, 16, 8);
      g.fillStyle = a; oval(g, x + 38, y + 48, 27, 27); g.fillStyle = c; oval(g, x + 38, y + 48, 20, 20);
      g.fillStyle = b; oval(g, x + 32, y + 42, 8, 5, -0.7); g.fillStyle = a; oval(g, x + 62, y + 8, 4, 4); oval(g, x + 50, y + 8, 3, 3);
    }
  },
  pipes(g, [a, b, c]) {
    for (const [x, w] of [[44, 18], [96, 26], [206, 18], [252, 26]]) { g.fillStyle = c; g.fillRect(x, 0, w, H); g.fillStyle = b; g.fillRect(x + 4, 0, w / 4, H); g.fillStyle = a; for (let y = 34; y < H; y += 68) box(g, x - 4, y, w + 8, 10, 3); }
    g.fillStyle = c; g.fillRect(96, 116, 156, 18); g.fillStyle = b; g.fillRect(96, 120, 156, 4);
    g.fillStyle = a; oval(g, 160, 125, 24, 24); g.fillStyle = C.cream; oval(g, 160, 125, 18, 18); line(g, C.coral, 3, [[160, 125], [170, 115]]);
  },
  gears(g, [a, b, c]) {
    for (const [x, y, r, n, col] of [[78, 70, 42, 10, c], [158, 122, 50, 12, b], [250, 66, 38, 9, a], [70, 188, 34, 8, b], [250, 184, 44, 11, c]]) {
      g.fillStyle = col; oval(g, x, y, r, r);
      for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(i / n * TAU); box(g, r - 5, -6, 14, 12, 3); g.restore(); }
      g.fillStyle = [a, b, c][(n + 1) % 3]; oval(g, x, y, r * 0.62, r * 0.62); g.fillStyle = col; oval(g, x, y, r * 0.24, r * 0.24);
    }
  },
  bottles(g, [a, b, c]) {
    for (const [x, h, col] of [[28, 150, c], [86, 108, a], [140, 176, b], [204, 124, c], [256, 158, a]]) {
      g.fillStyle = col; box(g, x, H - h, 44, h + 10, 14); box(g, x + 14, H - h - 22, 16, 30, 4);
      g.fillStyle = C.cream; box(g, x + 10, H - h - 28, 24, 10, 4); box(g, x + 7, H - h * 0.62, 30, h * 0.34, 5);
      g.fillStyle = col; oval(g, x + 22, H - h * 0.45, 8, 8);
    }
  },
  boilers(g, [a, b, c]) {
    for (const [x, y, r] of [[70, 150, 46], [160, 96, 54], [252, 156, 48]]) {
      g.fillStyle = c; g.fillRect(x - 9, 0, 18, y); g.fillRect(x - r + 8, y, 10, H - y); g.fillRect(x + r - 18, y, 10, H - y);
      g.fillStyle = b; oval(g, x, y, r, r); g.fillStyle = a; oval(g, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.28, -0.6);
      g.fillStyle = c; oval(g, x, y + r * 0.3, r * 0.44, r * 0.4); g.fillStyle = '#ffe89a'; oval(g, x, y + r * 0.34, r * 0.32, r * 0.28);
      g.fillStyle = a; for (let i = 0; i < 10; i++) { const v = i / 10 * TAU; oval(g, x + Math.cos(v) * r * 0.88, y + Math.sin(v) * r * 0.88, 2.4, 2.4); }
    }
  },
  moon(g, [a, b, c]) {
    g.fillStyle = '#fff3c4'; oval(g, 236, 62, 34, 34); g.fillStyle = '#ffe28a'; oval(g, 226, 54, 6, 5); oval(g, 246, 72, 8, 7); oval(g, 248, 50, 4, 3);
    g.fillStyle = '#ffffffcc'; for (let i = 0; i < 26; i++) oval(g, 22 + (i * 83) % 280, 22 + (i * 47) % 130, 1 + i % 3 * 0.5, 1 + i % 3 * 0.5);
    for (const [x, y, k] of [[60, 60, 1], [150, 40, 0.7], [110, 120, 0.8]]) { g.fillStyle = a; oval(g, x, y, 30 * k, 11 * k); oval(g, x - 14 * k, y - 6 * k, 14 * k, 11 * k); oval(g, x + 8 * k, y - 10 * k, 16 * k, 13 * k); }
    for (const [x, w, h, col] of [[16, 60, 74, c], [70, 48, 110, b], [128, 70, 62, c], [204, 46, 96, b], [252, 56, 70, c]]) {
      g.fillStyle = col; g.fillRect(x, H - h, w, h); g.beginPath(); g.moveTo(x - 6, H - h); g.lineTo(x + w / 2, H - h - 24); g.lineTo(x + w + 6, H - h); g.fill();
      g.fillStyle = '#ffe28a'; for (let y = H - h + 12; y < H - 24; y += 24) for (let q = x + 9; q < x + w - 12; q += 17) if ((q * 7 + y * 3) % 5 > 1) box(g, q, y, 8, 11, 2);
    }
  },
  temple(g, [a, b, c]) {
    g.fillStyle = '#fff6df'; oval(g, 160, 92, 60, 60);
    g.fillStyle = b; for (const [x, w, h] of [[40, 90, 70], [280, 90, 86], [160, 130, 44]]) { g.beginPath(); g.moveTo(x - w, H); g.quadraticCurveTo(x, H - h * 2, x + w, H); g.fill(); }
    for (const [x, base, n] of [[84, 226, 4], [236, 226, 5]]) for (let i = 0; i < n; i++) {
      const y = base - i * 34, w = 34 - i * 4;
      g.fillStyle = a; g.fillRect(x - w * 0.62, y - 22, w * 1.24, 24); g.fillStyle = '#ffe9b0'; box(g, x - 4, y - 16, 8, 14, 3);
      g.fillStyle = c; g.beginPath(); g.moveTo(x - w - 8, y - 24); g.quadraticCurveTo(x - w * 0.6, y - 26, x - w * 0.4, y - 36); g.lineTo(x + w * 0.4, y - 36); g.quadraticCurveTo(x + w * 0.6, y - 26, x + w + 8, y - 24); g.lineTo(x + w, y - 19); g.lineTo(x - w, y - 19); g.fill();
    }
    line(g, c, 1.5, [[16, 30], [90, 42], [160, 34], [230, 42], [304, 30]]);
    for (const [x, y] of [[52, 40], [125, 40], [195, 40], [268, 38]]) { g.fillStyle = '#f0a818'; g.fillRect(x - 4, y - 2, 8, 22); g.fillStyle = '#e8434a'; oval(g, x, y + 9, 10, 8.5); g.fillStyle = '#ffb3a0'; oval(g, x - 3, y + 7, 2.6, 4); }
  },
  laundry(g, [a, b, c]) {
    for (let k = 0; k < 3; k++) {
      const y = 26 + k * 70;
      g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(160, y + 18, 320, y); g.stroke();
      for (let i = 0; i < 6; i++) {
        const x = 34 + i * 48 + (k % 2) * 12, top = y + 9 - Math.abs(x - 160) * 0.05;
        g.fillStyle = [a, c, b][(i + k) % 3];
        if ((i + k) % 2) { box(g, x - 9, top, 18, 28, 3); box(g, x - 16, top, 32, 10, 3); } else { box(g, x - 7, top, 11, 24, 3); box(g, x - 7, top + 18, 18, 9, 4); }
      }
    }
  },
};

/** Hintergrund, Wände und Plattformen; ändert sich im Raum nie und wird nur einmal gezeichnet. */
export function paintRoom(g, room) {
  const look = lookOf(room);
  useRoom(room);
  const wall = g.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, look.sky[0]); wall.addColorStop(1, look.sky[1]);
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  BACK[room.look[1]](g, look.far);
  // Luftströmungen als helle Pfeile
  for (const [c0, r0, c1, r1, dir] of room.flow ?? []) {
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if ((c + r * 2) % 3 || tileAt(c, r) !== ' ') continue;
      g.save(); g.translate(c * TILE + 8, r * TILE + 8); g.rotate({ '>': 0, v: TAU / 4, '<': TAU / 2, '^': -TAU / 4 }[dir]);
      line(g, '#ffffffb0', 2.4, [[-3, -4], [2, 0], [-3, 4]]); g.restore();
    }
  }
  // Kacheln
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (tileAt(c, r) !== '#') continue;
    const x = c * TILE, y = r * TILE;
    g.fillStyle = look.side; g.fillRect(x, y, TILE, TILE);
    g.fillStyle = look.tile[(c + r) % 2]; box(g, x + 0.7, y + 0.7, 14.6, 14.6, 4);
    g.fillStyle = '#ffffff66'; box(g, x + 3, y + 2.6, 6, 2.4, 1.2);
  }
  // Oberkanten und Zuckerstangen-Plattformen
  for (let r = 1; r < ROWS; r++) for (let c = 1; c < COLS - 1; c++) {
    const t = tileAt(c, r);
    const edge = (q) => tileAt(q, r) === t && (t === '=' || tileAt(q, r - 1) !== '#'); // Mauern bekommen nur ganz oben eine Kante
    if (t === ' ' || !edge(c) || (c > 1 && edge(c - 1))) continue;
    let end = c; while (end < COLS - 1 && edge(end)) end++;
    const x = c * TILE, w = (end - c) * TILE, y = r * TILE;
    if (t === '=') {
      g.fillStyle = '#2b164526'; box(g, x + 2, y + 5, w - 2, 10, 5);
      g.fillStyle = look.plat[0]; box(g, x, y, w, 11, 5.5);
      g.save(); g.beginPath(); g.roundRect(x, y, w, 11, 5.5); g.clip();
      g.fillStyle = look.plat[1]; for (let k = x - 8; k < x + w; k += 16) { g.beginPath(); g.moveTo(k + 8, y); g.lineTo(k + 15, y); g.lineTo(k + 7, y + 11); g.lineTo(k, y + 11); g.fill(); }
      g.restore();
    }
    g.fillStyle = C.cream; box(g, x, y, w, 4.4, t === '=' ? 2.2 : 1.5);
  }
}

export function otter(g, p, t) {
  if (p.safe && p.hearts > 0 && Math.floor(t / 5) % 2) return;
  const run = p.ground && Math.abs(p.vx) > 0.2, leg = run ? Math.sin(p.walk / 3.2) : 0, bob = run ? Math.abs(leg) * 0.8 : Math.sin(t / 26) * 0.35;
  g.save(); g.translate(p.x, p.y); g.scale(p.dir * SIZE, SIZE);
  if (!p.ground) g.rotate(Math.max(-0.16, Math.min(0.2, p.vy * 0.05)));
  // Schwanz
  g.fillStyle = C.furDark; g.beginPath(); g.moveTo(-3, -7); g.quadraticCurveTo(-10, -2 - leg, -14, -6 + leg * 1.5); g.quadraticCurveTo(-10, 0, -2, -1.5); g.fill();
  // Füße
  const up = p.ground ? 0 : -1.5;
  oval(g, -2.6 - leg * 2.2, -1.2 + up, 3, 1.7); g.fillStyle = C.fur; oval(g, 2.6 + leg * 2.2, -1.2 + up, 3, 1.7);
  g.translate(0, -bob);
  // Körper
  g.fillStyle = C.fur; oval(g, 0, -6.6, 5.6, 6.2);
  g.fillStyle = C.belly; oval(g, 1.8, -5.8, 3.4, 4.7);
  // Halstuch
  g.fillStyle = C.coral; oval(g, 0.3, -11, 5, 1.9);
  g.beginPath(); g.moveTo(-3.5, -11.5); g.lineTo(-9 + leg, -11 + Math.sin(t / 7) * 0.8); g.lineTo(-7.5 + leg, -8.6); g.fill();
  // Kopf
  g.fillStyle = C.furDark; oval(g, -3.8, -19.6, 1.8, 1.8); oval(g, 3, -20, 1.6, 1.6);
  g.fillStyle = C.fur; oval(g, 0, -15.6, 6.4, 5.4);
  g.fillStyle = C.belly; oval(g, 3.5, -13.7, p.puff ? 4.3 : 3.7, p.puff ? 3.3 : 2.6);
  g.fillStyle = C.ink; oval(g, 5.4, -15.4, 1.3, 1);
  oval(g, 1.5, -16.8, 1, 1.25); g.fillStyle = '#fff'; oval(g, 1.85, -17.2, 0.36, 0.36);
  if (p.puff) { g.fillStyle = C.ink; oval(g, 6.6, -12.8, 0.9, 1); }
  // Arm
  g.strokeStyle = C.furDark; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -8.8); g.lineTo(p.puff ? 5 : 2.6, p.puff ? -9.6 : -5.6 + leg); g.stroke();
  g.restore();
}

/* Gesicht, gemeinsam für alle Wesen; Augen sitzen um (x, y) */
export function face(g, e, x, y) {
  g.fillStyle = '#fff'; oval(g, x - 2.3, y, 2.4, 2.8); oval(g, x + 2.6, y, 2.2, 2.7);
  g.fillStyle = C.ink; oval(g, x - 1.6, y + 0.3, 1.15, 1.5); oval(g, x + 3.1, y + 0.3, 1.1, 1.45);
  g.fillStyle = '#fff'; oval(g, x - 1.3, y - 0.3, 0.4, 0.5); oval(g, x + 3.4, y - 0.3, 0.4, 0.5);
  if (e.angry) { line(g, C.ink, 1.3, [[x - 4.6, y - 3.8], [x - 0.6, y - 2]]); line(g, C.ink, 1.3, [[x + 4.8, y - 3.8], [x + 1.2, y - 2]]); line(g, C.ink, 1, [[x - 1.4, y + 4.4], [x + 0.2, y + 3.6], [x + 1.8, y + 4.4]]); }
  else { g.fillStyle = C.ink; g.beginPath(); g.arc(x + 0.3, y + 3.3, 1.7, 0, Math.PI); g.fill(); }
}
const skin = (e, calm, wild = ['#e0182f', '#ff5a4d', '#8f0a22']) => (e.angry && !e.keep ? wild : calm); // Grund, Licht, Schatten
/** Bild je Art von Wesen; Füße bei 0,0, etwa 16 breit. */
const BODY = {
  crumb(g, e, t) { // zackiger, violetter Krümel
    const s = Math.sin((t + e.id * 17) / (e.angry ? 3.5 : 7)), [a, b, c] = skin(e, ['#7b35e8', '#a873ff', '#4a179c']);
    g.fillStyle = c; oval(g, -3 + s, -1, 2.6, 1.5); oval(g, 3 - s, -1, 2.6, 1.5);
    g.fillStyle = a; g.beginPath();
    for (let i = 0; i <= 20; i++) { const q = i % 2 ? 8.4 : 6.8, v = i / 20 * TAU; const x = Math.cos(v) * q, y = -7.4 + Math.sin(v) * q * (0.94 + s * 0.04); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.fill();
    g.fillStyle = b; oval(g, -2, -11, 4.2, 2.4, -0.3);
    face(g, e, 1.6, -7.8);
  },
  blot(g, e, t) { // grüner Tropfen, duckt sich vor dem Sprung
    const [a, b, c] = skin(e, ['#1fae4b', '#6fe37a', '#0d7230']), low = e.ground && e.rest < 14 ? 0.72 : e.ground ? 1 + Math.sin(t / 9 + e.id) * 0.05 : 1.15;
    g.save(); g.scale(2 - low > 1.2 ? 1.18 : 1, low);
    g.fillStyle = c; oval(g, 0, -1.6, 8.6, 2); 
    g.fillStyle = a; g.beginPath(); g.moveTo(0, -17.5); g.bezierCurveTo(2, -12, 8.4, -9, 8.4, -5); g.bezierCurveTo(8.4, 1, -8.4, 1, -8.4, -5); g.bezierCurveTo(-8.4, -9, -2, -12, 0, -17.5); g.fill();
    g.fillStyle = b; oval(g, -4, -7.6, 1.8, 3, 0.5);
    face(g, e, 1.4, -7);
    g.restore();
  },
  fluff(g, e, t) { // gelbe Fluse mit Flügeln
    const [a, b, c] = skin(e, ['#ffb300', '#ffe067', '#d97800']), f = Math.sin((t + e.id * 9) / (e.angry ? 2 : 4));
    g.fillStyle = '#ffffffdd'; oval(g, -7.6, -10 - f * 2.4, 5, 2.7, 0.5 + f * 0.5); oval(g, 7.2, -10 - f * 2.4, 5, 2.7, -0.5 - f * 0.5);
    g.fillStyle = c; for (let i = 0; i < 9; i++) { const v = i / 9 * TAU + t / 60; oval(g, Math.cos(v) * 5.6, -7.6 + Math.sin(v) * 5.6, 2.7, 2.7); }
    g.fillStyle = a; oval(g, 0, -7.6, 6.4, 6.4); g.fillStyle = b; oval(g, -2, -10.6, 3.4, 2);
    face(g, e, 1.2, -7.4);
  },
};
BODY.spitter = (g, e, t) => { // blauer Frosch mit Rohrmaul, bläst sich vor dem Spucken auf
  const [a, b, c] = skin(e, ['#1f7bff', '#7ab4ff', '#0d4bb0']), s = Math.sin((t + e.id * 5) / 7), k = 1 + (e.aim ? (34 - e.aim) / 34 * 0.22 : 0);
  g.fillStyle = c; oval(g, -4 + s, -1, 3, 1.6); oval(g, 4 - s, -1, 3, 1.6);
  g.save(); g.scale(k, k);
  g.fillStyle = a; oval(g, 0, -7, 8.2, 6.6); oval(g, -3, -12.6, 3.4, 3.4); oval(g, 3.4, -12.6, 3.4, 3.4);
  g.fillStyle = b; oval(g, -3.4, -5, 3, 3.4);
  g.fillStyle = c; box(g, 5, -8.6, 6, 6, 2); g.fillStyle = '#5b1286'; oval(g, 10.6, -5.6, 1.6, 2.4);
  g.fillStyle = '#fff'; oval(g, -2.6, -12.8, 2.3, 2.4); oval(g, 3.8, -12.8, 2.3, 2.4); g.fillStyle = C.ink; oval(g, -1.8, -12.6, 1.2, 1.4); oval(g, 4.6, -12.6, 1.2, 1.4);
  if (e.angry) { line(g, C.ink, 1.3, [[-6, -16.4], [-1.4, -14.8]]); line(g, C.ink, 1.3, [[7, -16.4], [2.6, -14.8]]); }
  g.restore();
};
BODY.ember = (g, e, t) => { // Kohle mit Flammenschopf, lodert vor dem Fallenlassen hoch auf
  const [a, b, c] = skin(e, ['#3b4a86', '#7f93dd', '#222c57']), s = Math.sin((t + e.id * 11) / 7), k = 1 + (e.aim ? (EMBER_AIM - e.aim) / EMBER_AIM * 0.55 : 0) + Math.sin(t / 3 + e.id) * 0.07;
  g.save(); g.translate(0, -10); g.scale(1, k);
  g.fillStyle = '#ff6a1f'; g.beginPath(); g.moveTo(-6.6, 0); g.quadraticCurveTo(-8.5, -5, -4.5, -8.5); g.quadraticCurveTo(-4, -6, -2.4, -5.6); g.quadraticCurveTo(-2, -10, 1.5, -12); g.quadraticCurveTo(1.4, -8, 3.6, -6); g.quadraticCurveTo(4.6, -7, 4.8, -9); g.quadraticCurveTo(8.6, -4, 6.6, 0); g.fill();
  g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(-3, -4, -1, -5); g.quadraticCurveTo(1, -8, 1.4, -5); g.quadraticCurveTo(4, -3, 4, 0); g.fill();
  g.restore();
  g.fillStyle = c; oval(g, -3.4 + s, -1, 2.8, 1.5); oval(g, 3.4 - s, -1, 2.8, 1.5);
  g.fillStyle = a; oval(g, 0, -6.6, 7.8, 6.2); g.fillStyle = b; oval(g, -3.4, -9.4, 2.8, 1.5, -0.5);
  if (e.aim) { g.fillStyle = '#ffd766'; oval(g, 0, -1.6, 4.6, 1.8); }
  face(g, e, 1.4, -7.2);
};
BODY.shell = (g, e, t) => { // rosa Käfer im türkisen Panzer mit Helm; ohne Panzer nur noch Splitter
  const [a, b, c] = skin(e, ['#ff6fb5', '#ffb3d9', '#c23a80']), s = Math.sin((t + e.id * 13) / (e.angry ? 4 : 8));
  g.save(); if (e.stun) g.rotate(Math.sin(t) * 0.14);
  g.fillStyle = c; oval(g, -4 + s, -1, 2.8, 1.5); oval(g, 4 - s, -1, 2.8, 1.5);
  g.fillStyle = a; oval(g, 0, -7, 7.2, 6.6);
  if (e.armor) {
    g.fillStyle = '#0b8f94'; oval(g, 0, -9.4, 9.2, 8.2); g.fillStyle = '#1fd0c8'; oval(g, 0, -10, 8.4, 7.4);
    g.fillStyle = '#b4fff4'; oval(g, -3.4, -14, 3, 1.7, -0.5);
    g.fillStyle = a; oval(g, 1.6, -6.8, 6.4, 4.7);
    g.fillStyle = '#ffd93b'; box(g, -8.6, -4, 17.2, 2.6, 1.3); oval(g, 0, -17.2, 2, 2);
  } else {
    g.fillStyle = b; oval(g, -2, -11.4, 3.4, 1.7, -0.3);
    g.fillStyle = '#1fd0c8'; g.beginPath(); g.moveTo(-7.4, -7); g.lineTo(-8.4, -11.500); g.lineTo(-5.4, -10); g.lineTo(-4.6, -13.4); g.lineTo(-2.4, -10.8); g.lineTo(-4.4, -7.6); g.fill();
  }
  face(g, e, 1.6, -7);
  g.restore();
};
export function drawBall(g, q, t) {
  if (q.kind === 'flame') { g.save(); g.translate(q.x, q.y); g.fillStyle = '#ffb02e66'; oval(g, 0, -7, 5, 11); g.scale(1.35 + Math.sin(t / 3) * 0.1, 1.5); ICON.steam(g); g.restore(); return; }
  g.fillStyle = '#5b1286'; oval(g, q.x, q.y, 5.6, 5.6); g.fillStyle = '#9a4fd6'; oval(g, q.x - 1 + Math.sin(t / 3), q.y - 1.6, 2.8, 2.2);
}

export function drawBeing(g, e, t, panic = 0, ice = false) {
  if (ice) t = 0;
  g.save(); g.translate(e.x + (panic ? Math.sin(t * 0.9 + e.id) * panic : 0), e.y - (e.wait > 0 && e.wait < 1e4 ? e.wait * 3.4 : 0));
  g.scale(e.dir * SIZE, SIZE);
  if (e.angry && e.keep) { // behält seine Farbe, die Wut zeigt ein roter Zackenkranz
    g.fillStyle = '#ff2f45'; g.beginPath();
    for (let i = 0; i < 24; i++) { const q = i % 2 ? 11 : 15.5 + Math.sin(t / 4 + i * 2) * 1.6, a = i / 24 * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, -8 + Math.sin(a) * q); }
    g.closePath(); g.fill();
  }
  BODY[e.kind](g, e, t);
  if (ice) { g.fillStyle = '#c9f3ff99'; box(g, -9.5, -17, 19, 17.5, 4); line(g, '#ffffff', 1.2, [[-6, -10], [-2, -14]]); line(g, '#ffffff', 1.2, [[-6, -6], [-4, -8]]); }
  g.restore();
}

/** Seifenhaut */
export function film(g, x, y, r, t, late, id) {
  const beat = late ? Math.sin(t / 3) * 0.07 : Math.sin((t + id * 9) / 18) * 0.025;
  g.save(); g.translate(x, y); g.scale(1 + beat, 1 - beat);
  const f = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
  f.addColorStop(0, '#ffffff18'); f.addColorStop(0.68, late ? '#ff5a5f44' : '#b9f1ff44'); f.addColorStop(0.86, late ? '#ff5a5faa' : '#ff9be0aa'); f.addColorStop(1, late ? '#fff6df' : '#8fd9ff');
  g.fillStyle = f; oval(g, 0, 0, r, r);
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.strokeStyle = '#fff27acc'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r * 0.82, 0.3, 1.5); g.stroke();
  g.fillStyle = '#ffffff'; oval(g, -r * 0.42, -r * 0.48, r * 0.25, r * 0.13, -0.7);
  g.restore();
}
const INSIDE = {
  water(g) { g.fillStyle = '#1684ff'; g.beginPath(); g.moveTo(0, -7); g.bezierCurveTo(6, 0, 5, 6, 0, 6); g.bezierCurveTo(-5, 6, -6, 0, 0, -7); g.fill(); g.fillStyle = '#a5dcff'; oval(g, -1.8, 1.6, 1, 2, 0.3); },
  spark(g) { g.fillStyle = '#ffd400'; g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(2, -7.500); g.lineTo(-5, 1); g.lineTo(-0.6, 1); g.lineTo(-2, 7.500); g.lineTo(5, -1.4); g.lineTo(0.8, -1.4); g.closePath(); g.fill(); g.stroke(); },
  fire(g) { ICON.steam(g); },
};
export function drawBubble(g, b, t) {
  const n = b.in.length, r0 = radius(b), r = r0 * (b.fly ? Math.min(1, (b.t + 3) / 10) : 1), late = n ? b.life < WARN : b.life < 70;
  b.in.forEach((e, i) => {
    const a = i / n * TAU + t / 90, q = n > 1 ? r0 * 0.46 : 0, k = n > 1 ? 0.68 : 0.8;
    g.save(); g.translate(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); g.rotate(Math.sin((t + i * 30) / 25) * 0.25); g.scale(k, k);
    drawBeing(g, { ...e, x: 0, y: 10.5, wait: 0 }, t * 1.6, late ? 1 : 0.25);
    g.restore();
  });
  if (b.kind) { g.save(); g.translate(b.x, b.y); INSIDE[b.kind](g); g.restore(); }
  if (b.letter) {
    g.fillStyle = RAINBOW['SAUBER'.indexOf(b.letter)]; oval(g, b.x, b.y, r * 0.8, r * 0.8);
    word(g, b.letter, b.x, b.y + 5, 15, '#fff');
  }
  const dip = b.dip > 0 ? Math.sin(b.dip / 12 * Math.PI) * 0.16 : 0; // gibt unter dem Otter kurz nach
  g.save(); g.translate(b.x, b.y); g.scale(1 + dip, 1 - dip); film(g, 0, 0, r, t, late, b.id); g.restore();
}
function word(g, s, x, y, size, color) {
  g.font = `${size}px "Lilita One", Nunito, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
  g.strokeStyle = C.ink; g.lineWidth = size / 5; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y);
}
/** Gesammelte Buchstaben, oben rechts im Raum. */
export function wordBar(g, letters) {
  [...'SAUBER'].forEach((c, i) => {
    const x = 228 + i * 13.5, got = letters.includes(c);
    g.fillStyle = got ? RAINBOW[i] : '#2b164533'; oval(g, x, 14, 6.2, 6.2);
    if (got) word(g, c, x, 17.6, 10, '#fff');
    else { g.font = '9px "Lilita One", Nunito, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffffffcc'; g.fillText(c, x, 17.2); }
  });
}

export function drawDrop(g, d) {
  if (d.wait) return;
  if (d.kind === 'fire') { g.save(); g.translate(d.x, d.y - 6); g.scale(1.3, 1.3); ICON.steam(g); g.restore(); return; }
  g.fillStyle = '#1684ff'; oval(g, d.x, d.y - 5, 8, 6); g.fillStyle = '#7cc8ff'; oval(g, d.x, d.y - 7, 6, 3); g.fillStyle = '#ffffffcc'; oval(g, d.x + d.dir * 4, d.y - 8, 1.8, 1.4);
}
export function drawFlame(g, f, t) {
  const k = Math.min(1, f.life / 40) * (1 + Math.sin(t / 3 + f.id) * 0.15);
  g.save(); g.translate(f.x, f.y - 6 * k); g.scale(1.1, k * 1.1); ICON.steam(g); g.restore();
}
/** Eingesammeltes Feuer kreist über dem Otter. */
export function drawFires(g, p, t, line) {
  line.points.forEach(([x, y], i) => { if (i > 3 && i % 3 === 0) { g.fillStyle = line.free ? '#ff7a2ecc' : '#8a8a9a99'; oval(g, x, y, 1.5, 1.5); } });
  if (!line.free && line.points.length) { // Deckung im Weg
    const [x, y] = line.points[line.points.length - 1];
    g.strokeStyle = '#e0364f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
  }
  for (let i = 0; i < p.fire; i++) { g.save(); g.translate(p.x + (i - (p.fire - 1) / 2) * 11, p.y - 37 + Math.sin(t / 8 + i) * 1.5); g.scale(0.72, 0.72 + Math.sin(t / 3 + i) * 0.08); ICON.fire(g); g.restore(); }
}
export function drawShot(g, s, t) {
  if (s.kind === 'fireball') { for (let i = 4; i >= 0; i--) { g.fillStyle = ['#fff3b0', '#ffd93b', '#ff9a2e', '#ff5a2e', '#ff3b3b88'][i]; oval(g, s.x - s.vx * i * 1.8, s.y - s.vy * i * 1.8 + Math.sin(t + i) * 0.8, 8 - i * 1.1, 8 - i * 1.1); } return; }
  if (s.kind === 'steam') { for (let i = 4; i >= 0; i--) { g.fillStyle = ['#fff6df', '#ffe14d', '#ffab2e', '#ff7a2e', '#ff4f6d'][i]; oval(g, s.x - s.dir * i * 5, s.y + Math.sin((s.t + i * 3) / 2) * 1.4, 7.5 - i * 0.9, 6.5 - i * 0.8); } return; }
  const pts = [0, 1, 2, 3, 4, 5].map((i) => [s.x - s.dir * i * 8, s.y + (i ? ((i + (t >> 1)) % 2 ? 5 : -5) : 0)]);
  line(g, C.ink, 5.5, pts); line(g, '#ffe600', 3.4, pts); line(g, '#ffffff', 1.2, pts);
}
export function drawWater(g, level, t) {
  if (level >= H) return;
  g.fillStyle = '#8a4fd0cc'; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, level + Math.sin(x / 14 + t / 12) * 2.2);
  g.lineTo(W, H); g.fill();
  g.strokeStyle = '#e3c4ff'; g.lineWidth = 2.4; g.beginPath();
  for (let x = 0; x <= W; x += 8) { const y = level + Math.sin(x / 14 + t / 12) * 2.2; x ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
}

const ITEM = {
  soap(g) { g.fillStyle = '#d9568d'; box(g, -6, -8, 12, 8, 3); g.fillStyle = '#ff9cc4'; box(g, -6, -8.6, 12, 6.4, 3); g.fillStyle = '#ffd3e6'; oval(g, 0, -5.6, 3.4, 1.6); },
  key(g) { g.strokeStyle = '#ffc93c'; g.lineWidth = 2.2; g.beginPath(); g.arc(-3.4, -5, 2.6, 0, TAU); g.moveTo(-0.8, -5); g.lineTo(6, -5); g.moveTo(3, -5); g.lineTo(3, -2); g.moveTo(5.6, -5); g.lineTo(5.6, -2); g.stroke(); },
  button(g) { g.fillStyle = '#2358b8'; oval(g, 0, -5, 5.2, 5.2); g.fillStyle = '#5d93f5'; oval(g, 0, -5.5, 4.2, 4); g.fillStyle = '#173d80'; oval(g, -1.5, -5.5, 0.8, 0.8); oval(g, 1.5, -5.5, 0.8, 0.8); },
  spoon(g) { g.fillStyle = '#e9f2f5'; oval(g, -3.4, -6.6, 3.6, 2.6, -0.4); g.strokeStyle = '#e9f2f5'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-1, -5.4); g.lineTo(6.4, -1.6); g.stroke(); g.fillStyle = '#a9c3cb'; oval(g, -3.4, -6.3, 2.2, 1.3, -0.4); },
  marble(g) { g.fillStyle = '#4fae5a'; oval(g, 0, -5, 5, 5); g.fillStyle = '#a6e08a'; oval(g, -0.6, -5, 2, 4.4, 0.6); g.fillStyle = '#fff'; oval(g, -2, -7.4, 1.1, 0.8); },
};
export function item(g, it, t) {
  if (it.life < 120 && Math.floor(t / 6) % 2) return;
  g.save(); g.translate(it.x, it.y + (it.ground ? Math.sin((t + it.id * 11) / 12) * 0.5 - 0.5 : 0)); g.scale(SIZE, SIZE); ITEM[it.kind](g); g.restore();
}

/* Werkzeuge: Zeichen in einem Feld von etwa 14 x 14, Mitte bei 0,0 */
const ICON = {
  stream(g) { g.fillStyle = '#2f8bd8'; for (const [x, y, r] of [[-4.6, 2.6, 2.6], [0, 0, 2.6], [4.4, -2.8, 2.6]]) oval(g, x, y, r, r); line(g, C.ink, 1.1, [[-6, -3], [-1.5, -5]]); line(g, C.ink, 1.1, [[1.5, 5], [6, 3]]); },
  reach(g) { line(g, C.ink, 1.8, [[-6, 0], [5, 0]]); line(g, C.ink, 1.8, [[2, -3.2], [5.4, 0], [2, 3.2]]); g.fillStyle = '#2f8bd8'; oval(g, -4.6, 0, 2.8, 2.8); },
  paws(g) { g.fillStyle = C.fur; oval(g, 0, 2.4, 3.8, 3.1); oval(g, -4.6, -1.2, 1.5, 2); oval(g, -1.7, -3.8, 1.5, 2.1); oval(g, 1.7, -3.8, 1.5, 2.1); oval(g, 4.6, -1.2, 1.5, 2); },
  frost(g) { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, x = Math.cos(a) * 6, y = Math.sin(a) * 6; line(g, '#1f8fc4', 1.7, [[-x, -y], [x, y]]); } g.fillStyle = '#1f8fc4'; oval(g, 0, 0, 2.2, 2.2); },
  magnet(g) { g.strokeStyle = '#d63d3d'; g.lineWidth = 3.4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-4, -5); g.lineTo(-4, 0.5); g.arc(0, 0.5, 4, Math.PI, 0, true); g.lineTo(4, -5); g.stroke(); g.fillStyle = C.ink; g.fillRect(-5.7, -6, 3.4, 2.6); g.fillRect(2.3, -6, 3.4, 2.6); },
  spring(g) { line(g, '#5b1286', 1.7, [[-4, 6], [4, 4.4], [-4, 2.4], [4, 0.6], [-4, -1.2]]); line(g, C.coral, 2.2, [[0, -2], [0, -6.4]]); line(g, C.coral, 2.2, [[-3, -4], [0, -7], [3, -4]]); },
  fire(g) { ICON.steam(g); },
  steam(g) { g.fillStyle = '#f0762e'; g.beginPath(); g.moveTo(0.5, -7); g.bezierCurveTo(6, -2, 6, 6, 0, 6.2); g.bezierCurveTo(-6, 6, -5.500, 0, -2.4, -2); g.bezierCurveTo(-1.6, -0.5, 1, -2, 0.5, -7); g.fill(); g.fillStyle = '#ffd766'; oval(g, 0.1, 3.4, 2.1, 2.5); },
  bomb(g) { g.fillStyle = C.ink; oval(g, -0.8, 1.4, 5, 5); g.fillStyle = '#fff'; oval(g, -2.6, -0.4, 1.4, 1.1); line(g, C.ink, 1.6, [[2.2, -3], [4, -5]]); g.fillStyle = C.coral; oval(g, 5, -5.8, 1.7, 1.7); },
  umbrella(g) { g.fillStyle = '#ff4fa3'; g.beginPath(); g.arc(0, 0, 6.6, Math.PI, 0); g.fill(); g.fillStyle = '#ffd3e6'; g.beginPath(); g.ellipse(0, 0, 2.4, 6.6, 0, Math.PI, 0); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 4.6); g.arc(1.8, 4.6, 1.8, Math.PI, 0, true); g.stroke(); },
  heart(g) { g.fillStyle = '#ff3d64'; g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-9, 0, -6.5, -6.5, -3, -6); g.quadraticCurveTo(-0.8, -5.6, 0, -3.4); g.quadraticCurveTo(0.8, -5.6, 3, -6); g.bezierCurveTo(6.5, -6.5, 9, 0, 0, 6); g.fill(); g.fillStyle = '#ffc2cf'; oval(g, -3, -3, 1.4, 1); },
  flood(g) { g.fillStyle = '#1684ff'; box(g, -4, -2.6, 8.4, 8, 1.6); line(g, '#1684ff', 1.8, [[-4, 2], [-6.6, -2.6]]); g.strokeStyle = '#0b57b0'; g.lineWidth = 1.4; g.beginPath(); g.arc(0.4, -2.6, 3.4, Math.PI, 0); g.stroke(); g.fillStyle = '#7cc8ff'; oval(g, -6.4, 1, 1, 1.4); oval(g, -5.6, 4.6, 1, 1.4); },
  ring(g) { g.strokeStyle = '#f0a500'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 1.8, 4.4, 0, TAU); g.stroke(); g.fillStyle = '#ff4fa3'; g.beginPath(); g.moveTo(0, -1.6); g.lineTo(-3.4, -5); g.lineTo(-1.6, -7); g.lineTo(1.6, -7); g.lineTo(3.4, -5); g.fill(); },
  storm(g) { g.fillStyle = '#7b8fd9'; oval(g, -2.6, -2.6, 3.6, 3); oval(g, 2.2, -3.4, 4, 3.4); g.save(); g.translate(0.4, 2.6); g.scale(0.62, 0.62); INSIDE.spark(g); g.restore(); },
  potion(g) { g.fillStyle = '#a062ff'; oval(g, 0, 2, 5, 4.8); g.fillStyle = '#d9b8ff'; oval(g, -1.8, 0.8, 1.3, 1.8, 0.4); g.fillStyle = '#a062ff'; g.fillRect(-1.6, -5.4, 3.2, 4); g.fillStyle = C.ink; box(g, -2.4, -7, 4.8, 2.2, 1); },
  lantern(g) { g.fillStyle = C.ink; box(g, -4, 4.4, 8, 2, 1); box(g, -3, -5.6, 6, 1.8, 0.9); RAINBOW.slice(0, 4).forEach((c, i) => { g.fillStyle = c; g.fillRect(-4 + i * 2, -3.8, 2, 8.2); }); g.strokeStyle = C.ink; g.lineWidth = 1.2; g.beginPath(); g.arc(0, -5.6, 2.2, Math.PI, 0); g.stroke(); },
};
ICON.fire = (g) => { g.fillStyle = '#ff4a2e'; g.beginPath(); g.moveTo(0, -8); g.bezierCurveTo(8, -1, 7, 7, 0, 7); g.bezierCurveTo(-7, 7, -7, 0, -3.4, -3); g.bezierCurveTo(-2, -1, 0.6, -3, 0, -8); g.fill(); g.fillStyle = '#ffd93b'; g.beginPath(); g.moveTo(0.6, -2); g.bezierCurveTo(5, 2, 3, 6.4, 0, 6.4); g.bezierCurveTo(-3.6, 6.4, -3, 2, 0.6, -2); g.fill(); };
/** Stick und Knöpfe; pads: Plätze aus placePads, on: was gerade gedrückt ist. */
export function drawPads(g, pads, on) {
  const disc = (x, y, r, fill, edge) => { g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 1.5, 0, TAU); g.fill(); g.stroke(); };
  const { stick } = on, R = pads.stick.r;
  disc(stick.x, stick.y, R, '#fff6df1c', '#fff6df77');
  g.fillStyle = '#fff6dfcc'; oval(g, stick.x + stick.dx, stick.y, R * 0.46, R * 0.46);
  g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center';
  for (const [q, down, fill, text] of [[pads.blow, on.blow, '#fff6df33', 'Pusten'], [pads.jump, on.jump, '#ff5a5fcc', 'Springen']]) {
    disc(q.x, q.y, q.r, down ? '#ff5a5f' : fill, down ? '#fff6df' : '#fff6dfaa');
    g.save(); g.translate(q.x, q.y - 9); g.scale(0.85, 0.85); g.translate(-20, -20); g.strokeStyle = '#fff6df'; g.lineWidth = 3.5; g.beginPath();
    if (q === pads.jump) { g.moveTo(20, 32); g.lineTo(20, 9); g.moveTo(10, 18); g.lineTo(20, 8); g.lineTo(30, 18); }
    else { g.arc(18, 22, 11, 0, TAU); g.moveTo(36, 11); g.arc(31, 11, 5, 0, TAU); g.moveTo(11, 21); g.arc(18, 22, 7, Math.PI, Math.PI * 1.4); }
    g.stroke(); g.restore();
    g.font = '600 13px Nunito, sans-serif'; g.fillStyle = '#2b164580'; g.fillText(text, q.x, q.y + 22); g.fillStyle = '#fff6df'; g.fillText(text, q.x, q.y + 21);
  }
}
export function badge(g, kind, x, y, r = 9.5) {
  g.save(); g.translate(x, y); g.scale(r / 9.5, r / 9.5);
  g.fillStyle = '#d9971e'; oval(g, 0, 0.8, 9.5, 9.5);
  g.fillStyle = '#ffd766'; oval(g, 0, 0, 9.5, 9.5);
  g.fillStyle = C.cream; oval(g, 0, 0, 7.9, 7.9);
  ICON[kind](g); g.restore();
}
function chest(g, x, y, k = 1, open = false) { // Schatztruhe, Unterkante bei y
  g.save(); g.translate(x, y); g.scale(k, k);
  g.fillStyle = '#7a3b12'; box(g, -13, -13, 26, 13, 2.5); g.fillStyle = '#b8621f'; box(g, -11.5, -11.5, 23, 10, 1.5);
  g.save(); g.translate(0, -12); if (open) g.rotate(-0.5);
  g.fillStyle = '#7a3b12'; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(-13, -10, 0, -10); g.quadraticCurveTo(13, -10, 13, 0); g.fill();
  g.fillStyle = '#d97a2b'; g.beginPath(); g.moveTo(-11, -1.5); g.quadraticCurveTo(-11, -8.4, 0, -8.4); g.quadraticCurveTo(11, -8.4, 11, -1.5); g.fill();
  g.restore();
  g.fillStyle = '#ffd93b'; box(g, -13.5, -13.5, 27, 2.8, 1); box(g, -3, -15, 6, 7.5, 1.6); g.fillStyle = C.ink; oval(g, 0, -11.6, 1.2, 1.5);
  g.restore();
}
/** Farbaufgabe: Bilder in der richtigen Reihenfolge, am Ende die Truhe. time: Schritte seit dem Betreten des Raums.
 *  Zu Beginn ist sie groß bei from, dann wandert sie nach to, beides { x, y, k }. */
export const orderSize = (o) => ({ width: o.kinds.length * 27 + 28, height: 24 });
export function orderBar(g, o, time, t, from, to) {
  const q = Math.max(0, Math.min(1, (time - 150) / 30)), mix = (a, b) => a + (b - a) * q, k = mix(from.k, to.k), gap = 27, n = o.kinds.length;
  g.save(); g.translate(mix(from.x, to.x), mix(from.y, to.y)); g.scale(k, k);
  if (o.failed) g.globalAlpha = 0.55;
  const x0 = -n * gap / 2;
  g.fillStyle = '#fff6dfee'; g.strokeStyle = C.ink; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x0 - 13, -11, n * gap + 26, 22, 11); g.fill(); g.stroke();
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * gap, now = !o.failed && i === o.at;
    if (now && i < n) { g.fillStyle = '#ffd93b'; oval(g, x, 0, 10 + Math.sin(t / 8) * 0.8, 10 + Math.sin(t / 8) * 0.8); }
    if (i < n) { g.save(); g.translate(x, 6.5); g.scale(0.68, 0.68); drawBeing(g, { kind: o.kinds[i], id: i, x: 0, y: 0, dir: 1, ground: true, rest: 99, armor: true }, now ? t : 0); g.restore(); }
    else chest(g, x, 7, 0.62);
    if (i < o.at) line(g, '#12a83a', 3, [[x - 1, 4], [x + 2.5, 7.5], [x + 8, 0]]);
    if (i < n) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(x + 11, -3); g.lineTo(x + 16, 0); g.lineTo(x + 11, 3); g.fill(); }
  }
  if (o.failed) { g.globalAlpha = 1; const x = x0 + n * gap; line(g, '#e0182f', 2.6, [[x - 6, -6], [x + 6, 6]]); line(g, '#e0182f', 2.6, [[x + 6, -6], [x - 6, 6]]); }
  g.restore();
}
/** Ein hüpfender Pfeil über jedem Wesen, das jetzt an der Reihe ist. */
export function orderMarks(g, game, t) {
  const o = game.order, kind = o.failed ? null : o.kinds[o.at];
  if (!kind) return;
  const mark = (x, top) => {
    const y = Math.max(9, top + Math.sin(t / 7) * 1.8);
    g.fillStyle = '#ffe600'; g.strokeStyle = C.ink; g.lineWidth = 1.4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 6, y - 8); g.lineTo(x + 6, y - 8); g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
  };
  for (const e of game.enemies) if (e.kind === kind && !e.wait) mark(e.x, e.y - 24);
  for (const b of game.bubbles) if (b.in.length && b.in.every((e) => e.kind === kind)) mark(b.x, b.y - radius(b) - 2);
}
/** Waschzuber: Wasser im Sichtfenster und Schaumberg zeigen, wie voll er ist; kurz vor dem Überlaufen wackelt er. */
export function drawTub(g, { x, y, holds }, { fill, out }, t) {
  const k = Math.min(1, fill / holds), late = k > 0.75 && k < 1;
  g.save(); g.translate(x, y); if (late) g.rotate(Math.sin(t / 2.5) * 0.05);
  // Schaumberg wächst über den Rand
  const foam = Math.round(k * 13);
  for (let i = 0; i < foam; i++) {
    const row = i < 6 ? 0 : i < 10 ? 1 : 2, n = [6, 4, 3][row], c = i - [0, 6, 10][row], px = (c - (n - 1) / 2) * 6.6, py = -27 - row * 5 + Math.sin(t / 15 + i) * 0.5;
    g.fillStyle = '#f2fbff'; g.strokeStyle = '#4fa3dc'; g.lineWidth = 0.8; g.beginPath(); g.arc(px, py, 4.6 - row * 0.4, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#ffc4ec99'; oval(g, px + 1, py + 1.3, 1.8, 1.6); g.fillStyle = '#fff'; oval(g, px - 1.4, py - 1.5, 1.2, 1.1);
  }
  g.fillStyle = '#7a3b12'; g.beginPath(); g.moveTo(-21, -26); g.lineTo(21, -26); g.lineTo(17, 0); g.lineTo(-17, 0); g.fill();
  g.fillStyle = '#c97a35'; g.beginPath(); g.moveTo(-19, -25); g.lineTo(19, -25); g.lineTo(15.4, -1.4); g.lineTo(-15.4, -1.4); g.fill();
  for (const s of [-1, 1]) line(g, '#7a3b12', 1.1, [[s * 13.6, -24], [s * 11, -2]]);
  line(g, '#aab4c8', 2.6, [[-19.6, -21], [19.6, -21]]); line(g, '#aab4c8', 2.6, [[-16.6, -4], [16.6, -4]]);
  g.fillStyle = C.ink; box(g, -8, -19, 16, 13.5, 3); g.fillStyle = '#d8f0ff'; box(g, -6.6, -17.6, 13.2, 10.7, 2); // Sichtfenster
  g.save(); g.beginPath(); g.roundRect(-6.6, -17.6, 13.2, 10.7, 2); g.clip();
  g.fillStyle = late ? '#ff4f5e' : '#1f86ff'; g.fillRect(-7, -6.9 - 10.7 * k + Math.sin(t / 10) * 0.4, 14, 12); g.restore();
  if (out) for (const [px, w] of [[-14, 5], [12, 6], [-3, 4]].slice(0, out)) { g.fillStyle = '#f2fbffdd'; oval(g, px, -1, w, 2.4); } // Pfützen
  g.restore();
}
export function gift(g, it, t) {
  if (it.life < 150 && Math.floor(t / 7) % 2) return;
  const y = it.y - 15 + Math.sin(t / 14) * 1.6;
  g.fillStyle = '#ffffff66'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t / 70; g.beginPath(); g.moveTo(it.x, y); g.arc(it.x, y, 24, a, a + 0.36); g.fill(); }
  if (it.kind === 'chest') chest(g, it.x, it.y - Math.abs(Math.sin(t / 12)) * 3, 1.15);
  else badge(g, it.kind, it.x, y, 13);
}
/** Laufende Kräfte mit Restzeit, oben links im Raum. */
export function powerBar(g, powers, table) {
  let x = 30;
  for (const k of Object.keys(powers)) {
    if (powers[k] > 120 || Math.floor(powers[k] / 8) % 2) badge(g, k, x, 14, 8);
    g.strokeStyle = C.ink; g.lineWidth = 2.6; g.beginPath(); g.arc(x, 14, 9.6, 0, TAU); g.stroke();
    g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath(); g.arc(x, 14, 9.6, -TAU / 4, -TAU / 4 + TAU * Math.min(1, powers[k] / table[k].ticks)); g.stroke();
    x += 25;
  }
}

// Tropfen und Punktzahlen, reine Zierde
export function createSparks() {
  const drops = [], texts = [];
  return {
    burst(x, y, n, r, colors) {
      for (let i = 0; i < n; i++) { const a = i / n * TAU, v = 0.6 + (i * 7 % 5) * 0.25; drops.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.5, t: 26, c: colors[i % colors.length] }); }
    },
    text(x, y, s, big, t = 60) { texts.push({ x: Math.max(48, Math.min(W - 48, x)), y: Math.max(24, y), s, t, long: t > 60, big }); },
    step() {
      for (const d of drops) { d.x += d.vx; d.y += d.vy; d.vy += 0.07; d.t--; }
      for (const q of texts) { q.y -= q.long ? 0.06 : 0.35; q.t--; }
      for (const l of [drops, texts]) for (let i = l.length - 1; i >= 0; i--) if (l[i].t <= 0) l.splice(i, 1);
    },
    draw(g) {
      for (const d of drops) { g.fillStyle = d.c; oval(g, d.x, d.y, d.t / 12, d.t / 12); }
      g.textAlign = 'center'; g.lineJoin = 'round';
      for (const q of texts) {
        g.globalAlpha = Math.min(1, q.t / 20);
        g.font = `${q.big ? 20 : 12}px "Lilita One", Nunito, sans-serif`;
        g.strokeStyle = C.ink; g.lineWidth = q.big ? 5 : 3.4; g.strokeText(q.s, q.x, q.y);
        g.fillStyle = q.big ? '#ffe14d' : C.cream; g.fillText(q.s, q.x, q.y);
      }
      g.globalAlpha = 1;
    },
  };
}
