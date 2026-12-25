// Bilder der Endgegner und ihrer Angriffe.
import { TAU, C, oval, box, line, face, film } from './art.js';
import { TILE, W, H } from './level.js';
import { BOSSES, FOAM_NEED, FOG_LIFE, FOG_R, LOCK, GEYSER, windWidth, HIP, TAIL_REACH, SWING, bossParts, bossRadius, facing } from './boss.js';

const lump = (g, r, q, color, off = 0) => { g.fillStyle = color; for (let i = 0; i < 8; i++) { const v = i / 8 * TAU + 0.3; oval(g, Math.cos(v) * r * 0.62, Math.sin(v) * r * 0.62 + off, q, q); } oval(g, 0, off, r * 0.8, r * 0.8); };
const shape = (g, color, pts, r) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r))); g.closePath(); g.fill(); };
const look = (g, b, r, x = -0.2, y = -1) => { g.save(); g.scale(r / 9, r / 9); face(g, { angry: !b.held }, x, y); g.restore(); };

/* Bilder um (0, 0), Radius r */
const BODY = {
  lump(g, b, r, t, frost) {
    lump(g, r, r * 0.42, '#5b1286', 2); lump(g, r, r * 0.38, frost ? '#7fb7ff' : ['#ff3b5c', '#ff5a2e', b.kind === 'king' ? '#1f7bff' : '#c22fd0'][b.stage - 1]);
    ['#ffd93b', '#4fd35f', '#35b6ff', '#ff9ad0'].forEach((c, i) => { g.fillStyle = c; const v = i * 1.7 + 0.6; oval(g, Math.cos(v) * r * 0.68, Math.sin(v) * r * 0.68, r * 0.13, r * 0.13); });
    g.fillStyle = '#ffffff55'; oval(g, -r * 0.35, -r * 0.55, r * 0.35, r * 0.16, -0.4);
    look(g, b, r);
  },
  king(g, b, r, t, frost) {
    BODY.lump(g, b, r, t, frost);
    shape(g, '#ffd93b', [[-0.6, -0.75], [-0.7, -1.3], [-0.3, -1.05], [0, -1.45], [0.3, -1.05], [0.7, -1.3], [0.6, -0.75]], r); g.strokeStyle = C.ink; g.lineWidth = 1.2; g.stroke();
  },
  zisch(g, b, r, t, frost) { // roter Zwilling mit Flammenschopf
    const k = 1 + (b.act === 'flames' ? 0.5 : 0) + Math.sin(t / 3) * 0.08;
    g.save(); g.translate(0, -r * 0.5); g.scale(1, k); shape(g, '#ff9a1f', [[-0.75, 0.1], [-0.85, -0.7], [-0.45, -0.45], [-0.25, -1.15], [0.1, -0.6], [0.35, -1.25], [0.5, -0.5], [0.85, -0.75], [0.75, 0.1]], r); shape(g, '#ffe14d', [[-0.4, 0.1], [-0.3, -0.45], [0, -0.3], [0.2, -0.75], [0.45, 0.1]], r); g.restore();
    g.fillStyle = '#8f0a22'; oval(g, 0, 2, r, r * 0.92); g.fillStyle = frost ? '#7fb7ff' : '#f0303f'; oval(g, 0, 0, r, r * 0.92);
    g.fillStyle = '#ff8a7a'; oval(g, -r * 0.4, -r * 0.45, r * 0.32, r * 0.17, -0.5); g.fillStyle = '#ffd0a0'; oval(g, r * 0.05, r * 0.5, r * 0.5, r * 0.26);
    look(g, b, r);
  },
  zasch(g, b, r, t, frost) { // blauer Zwilling mit Tropfenhut
    g.fillStyle = '#0b3f9c'; oval(g, 0, 2, r, r * 0.92);
    g.fillStyle = frost ? '#7fb7ff' : '#1f86ff'; g.beginPath(); g.moveTo(Math.sin(t / 9) * 3, -r * 1.75); g.quadraticCurveTo(r * 0.25, -r * 1.05, r * 0.8, -r * 0.55); g.lineTo(-r * 0.8, -r * 0.55); g.quadraticCurveTo(-r * 0.25, -r * 1.05, Math.sin(t / 9) * 3, -r * 1.75); g.fill(); oval(g, 0, 0, r, r * 0.92);
    g.fillStyle = '#8fd0ff'; oval(g, -r * 0.4, -r * 0.5, r * 0.32, r * 0.17, -0.5); g.fillStyle = '#c8ecff'; oval(g, r * 0.05, r * 0.5, r * 0.5, r * 0.26);
    look(g, b, r);
  },
  ghost(g, b, r, t, frost) { // Bettlaken mit Wäscheklammer
    g.fillStyle = frost ? '#bfe0ff' : '#ffffff'; g.beginPath(); g.arc(0, -r * 0.1, r, Math.PI, 0);
    for (let i = 0; i <= 6; i++) g.lineTo(r - i * r / 3, r * (0.95 + (i % 2 ? -0.22 : 0.05)) + Math.sin(t / 7 + i) * 2);
    g.closePath(); g.fill(); g.strokeStyle = '#8a76d6'; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#e4dcff'; oval(g, r * 0.62, r * 0.25, r * 0.16, r * 0.5);
    g.fillStyle = '#ff9a2e'; box(g, -r * 0.18, -r * 1.32, r * 0.14, r * 0.42, 1.5); box(g, r * 0.04, -r * 1.32, r * 0.14, r * 0.42, 1.5);
    g.fillStyle = '#ffb3d1'; oval(g, -r * 0.6, r * 0.2, r * 0.16, r * 0.1); oval(g, r * 0.45, r * 0.2, r * 0.16, r * 0.1);
    look(g, b, r, 0, -1.4);
  },
};

function dragon(g, b, t, frost) {
  const parts = bossParts(b), r = bossRadius(b), dir = facing(b), jade = frost ? '#7fb7ff' : '#12a877', gold = '#ffc62e';
  for (let i = parts.length - 1; i > 0; i--) { // Schwanz zuerst
    const [x, y, q] = parts[i], [px, py] = parts[i - 1], a = Math.atan2(py - y, px - x);
    g.save(); g.translate(x, y); g.rotate(a);
    if (i === parts.length - 1) { // Stachelkugel an der Spitze
      for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * TAU / 8 + t / 30); shape(g, '#ffe9b0', [[1.05, -0.45], [2.1, 0], [1.05, 0.45]], q); g.restore(); }
      g.fillStyle = '#b3172b'; oval(g, 0, 1, q * 1.4, q * 1.4); g.fillStyle = '#ff4f3d'; oval(g, 0, 0, q * 1.3, q * 1.3); g.fillStyle = '#ff9a8a'; oval(g, -q * 0.4, -q * 0.5, q * 0.4, q * 0.25);
      g.restore(); continue;
    }
    g.fillStyle = '#ff4f3d'; g.beginPath(); g.moveTo(-q * 0.6, -q * 0.7); g.lineTo(-q * 0.2, -q * 1.8); g.lineTo(q * 0.6, -q * 0.7); g.fill();
    g.fillStyle = '#0a6b4c'; oval(g, 0, 1.4, q * 1.12, q); g.fillStyle = i % 2 ? jade : '#2cc795'; oval(g, 0, 0, q * 1.12, q);
    g.fillStyle = gold; oval(g, 0, q * 0.5, q * 0.72, q * 0.36);
    g.restore();
    if (i === 3 || i === 7) { g.fillStyle = gold; oval(g, x - 3, y + q + 2 + Math.sin(t / 9 + i) * 2, 3, 4.5); oval(g, x + 4, y + q + 2 - Math.sin(t / 9 + i) * 2, 3, 4.5); }
  }
  const open = b.aim || b.doing ? 1 : 0, puff = b.act === 'wind' && b.aim ? 1 + (50 - b.aim) / 50 * 0.28 : 1;
  g.save(); g.translate(b.x, b.y); g.scale(dir, 1);
  shape(g, '#ff4f3d', [[-0.2, -0.9], [-1.5, -1.1], [-1, -0.5], [-1.8, -0.1], [-1, 0.2], [-1.4, 0.9], [-0.2, 0.7]], r); // Mähne
  line(g, gold, 3.4, [[-r * 0.2, -r * 0.7], [-r * 0.55, -r * 1.4], [-r * 0.3, -r * 1.75]]); line(g, gold, 3.4, [[r * 0.25, -r * 0.75], [r * 0.05, -r * 1.5], [r * 0.4, -r * 1.8]]);
  g.save(); g.scale(puff, puff);
  g.fillStyle = '#0a6b4c'; oval(g, 0, 2, r, r * 0.86);
  if (open) { g.fillStyle = '#7a1024'; oval(g, r * 0.75, r * 0.32, r * 0.62, r * 0.42); g.fillStyle = b.act === 'bolt' ? '#ffe600' : '#ffffff'; oval(g, r * 0.85, r * 0.32, r * 0.3, r * 0.2); }
  g.fillStyle = jade; oval(g, 0, 0, r, r * 0.86); oval(g, r * 0.8, r * (open ? 0 : 0.18), r * 0.6, r * 0.38); if (open) oval(g, r * 0.62, r * 0.68, r * 0.5, r * 0.18);
  g.fillStyle = '#5fe3b8'; oval(g, -r * 0.2, -r * 0.5, r * 0.4, r * 0.16, -0.3); g.fillStyle = '#0a6b4c'; oval(g, r * 1.1, r * (open ? -0.1 : 0.06), 1.8, 1.4);
  g.restore();
  for (const s of [0, 1]) { const w = Math.sin(t / 10 + s * 2) * 4; g.strokeStyle = gold; g.lineWidth = 1.8; g.beginPath(); g.moveTo(r * 1.15, r * 0.25); g.quadraticCurveTo(r * 1.9, r * 0.3 + w, r * 1.6 - s * 5, r * 1.3 + w); g.stroke(); }
  g.save(); g.scale(r / 9, r / 9); g.fillStyle = '#fff'; oval(g, -0.4, -2.6, 2.4, 2.7); oval(g, 4, -2.6, 2, 2.4); g.fillStyle = C.ink; oval(g, 0.3, -2.3, 1.2, 1.6); oval(g, 4.6, -2.3, 1, 1.4);
  if (!b.held) { line(g, C.ink, 1.3, [[-3, -6.4], [1.4, -4.6]]); line(g, C.ink, 1.3, [[6.6, -6], [3.2, -4.6]]); } g.restore();
  g.restore();
}

/** Schaum am Rand der Figur: Häufchen aus vielen kleinen durchsichtigen Bläschen, je mehr Treffer, desto dichter. */
const SUDS = Array.from({ length: 14 }, (_, i) => Array.from({ length: 9 }, (_, n) => {
  const a = n * 2.4 + i, d = n ? 0.1 + 0.055 * n ** 0.7 : 0;
  return [Math.cos(a) * d, Math.sin(a) * d, 0.05 + ((i * 5 + n * 7) % 9) * 0.009, i * 1.7 + n];
}));
function suds(g, r, k, t) {
  const all = [];
  SUDS.forEach((heap, i) => {
    const size = Math.min(1, k * SUDS.length - i); if (size <= 0) return;
    const v = i * 2.4, q = 0.78 + (i % 3) * 0.12;
    for (const [x, y, s, ph] of heap) all.push([(Math.cos(v) * q + x * size) * r, (Math.sin(v) * q + y * size) * r + Math.sin(t / 14 + ph) * 0.25, s * size * r * (1 + Math.sin(t / 11 + ph) * 0.08)]);
  });
  if (!all.length) return;
  const each = (dx, dy, m) => { g.beginPath(); for (const [x, y, s] of all) { g.moveTo(x + (dx + m) * s, y + dy * s); g.arc(x + dx * s, y + dy * s, s * m, 0, 7); } };
  g.fillStyle = '#eaf7ffcc'; each(0, 0, 1.3); g.fill();
  g.strokeStyle = '#4fa3dc'; g.lineWidth = 0.5; each(0, 0, 1); g.stroke();
  g.fillStyle = '#ffc4ec88'; each(0.3, 0.35, 0.45); g.fill();
  g.fillStyle = '#ffffff'; each(-0.35, -0.35, 0.32); g.fill();
}

export function drawBoss(g, b, t, frost) {
  const r = bossRadius(b), k = b.foam / FOAM_NEED, wob = frost ? 0 : Math.sin(t / 8) * 0.05;
  // unsichtbar: nur kurz vor einem Angriff verrät es ein Schimmer, auch der Schaum verschwindet mit
  const seen = b.gone ? (b.aim ? 0.4 : b.gone < 30 ? 1 - b.gone / 30 : 0) : b.act === 'vanish' ? (Math.floor(b.aim / 5) % 2 ? 0.35 : 0.9) : 1;
  g.save(); g.globalAlpha = seen; if (b.aim && (b.act === 'dive' || b.act === 'geyser')) g.translate(Math.sin(t * 1.3) * 2, 0);
  if (b.kind === 'dragon') dragon(g, b, t, frost);
  else { g.translate(b.x, b.y); g.scale(1 + wob, 1 - wob); BODY[b.kind](g, b, r, t, frost); }
  g.restore();
  g.save(); g.globalAlpha = seen; g.translate(b.x, b.y); suds(g, r, k, t); g.restore();
  if (b.daze) for (let i = 0; i < 4; i++) { // benommen: Sterne kreisen
    const v = i / 4 * TAU + t / 12, x = b.x + Math.cos(v) * r * 1.05, y = b.y - r * 1.05 + Math.sin(v) * r * 0.3;
    g.fillStyle = '#ffe600'; g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - TAU / 4, q = k % 2 ? 2.4 : 5.4; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fill(); g.stroke();
  }
  if (b.held) film(g, b.x, b.y, r + 9, t, b.held < 120, 5);
  else if (seen > 0.8) { const y = b.y - r * (BOSSES[b.kind].attacks ? 1.75 : 1) - 12; g.fillStyle = C.ink; box(g, b.x - 18, y, 36, 5, 2.5); g.fillStyle = '#fff'; box(g, b.x - 17, y + 1, Math.max(3, 34 * k), 3, 1.5); }
}

/** Vorwarnungen und Wirkungen, über allen Figuren. */
export function drawAttacks(g, game, t) {
  for (const f of game.fogs) { // im Nebel sieht man nichts mehr
    const k = Math.min(1, (FOG_LIFE - f.life) / 50), a = Math.min(1, f.life / 60), r = FOG_R * (0.25 + 0.75 * k);
    g.save(); g.globalAlpha = a; g.fillStyle = '#cfd8ee';
    for (let i = 0; i < 9; i++) { const v = i / 9 * TAU + t / 160; oval(g, f.x + Math.cos(v) * r * 0.62, f.y + Math.sin(v) * r * 0.5, r * 0.46, r * 0.42); }
    g.fillStyle = '#e9eefb'; oval(g, f.x, f.y, r * 0.8, r * 0.66); g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) oval(g, f.x + Math.cos(t / 90 + i * 1.6) * r * 0.42, f.y + Math.sin(t / 70 + i * 1.6) * r * 0.32, r * 0.24, r * 0.17);
    g.restore();
  }
  for (const b of game.bosses) {
    if (b.aim && (b.act === 'dive' || b.act === 'haunt')) { // Zielscheibe am Boden der Gefahr
      const set = b.aim <= 34, r = bossRadius(b) + 3, k = set ? 1 : 1 + (b.aim - 34) / 60;
      g.save(); g.translate(b.tx, b.ty); g.globalAlpha = set ? 1 : 0.75;
      g.fillStyle = set && Math.floor(t / 4) % 2 ? '#ff3b1f66' : '#ff3b1f2e'; oval(g, 0, 0, r, r);
      g.strokeStyle = set ? '#ff3b1f' : '#ffffff'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke();
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t / 40; line(g, set ? '#ff3b1f' : '#ffffff', 2.6, [[Math.cos(a) * r * k, Math.sin(a) * r * k], [Math.cos(a) * (r * k + 7), Math.sin(a) * (r * k + 7)]]); }
      if (b.act === 'haunt') { g.globalAlpha = 0.2 + (80 - b.aim) / 200; BODY.ghost(g, b, bossRadius(b), t); }
      g.restore();
    }
    if (b.act === 'geyser') { // erst blubbert es am Boden, dann schießt das Wasser hoch
      const x = b.tx, base = H - TILE, set = b.aim <= 42;
      if (b.aim) {
        g.fillStyle = set ? '#1f86ff55' : '#1f86ff22'; g.fillRect(x - GEYSER, 0, GEYSER * 2, base);
        for (let i = 0; i < 9; i++) { const q = (t * (set ? 2.2 : 1.1) + i * 13) % 34; g.fillStyle = '#8fd0ff'; g.strokeStyle = '#0b57b0'; g.lineWidth = 1; g.beginPath(); g.arc(x + ((i * 7) % 27) - 13, base - q, 2 + (i % 3), 0, TAU); g.fill(); g.stroke(); }
      } else {
        const top = Math.max(0, base - (32 - b.doing) * 34);
        g.fillStyle = '#0b57b0'; g.fillRect(x - GEYSER - 1.5, top, GEYSER * 2 + 3, base - top); g.fillStyle = '#1f86ff'; g.fillRect(x - GEYSER + 1, top, GEYSER * 2 - 2, base - top);
        for (let i = 0; i < 5; i++) { const y = base - ((t * 9 + i * 50) % 240); if (y > top) line(g, '#c8ecff', 2.6, [[x - 11 + i * 5.4, y], [x - 11 + i * 5.4, y + 22]]); }
        for (let i = 0; i < 7; i++) { g.fillStyle = '#ffffff'; oval(g, x + Math.sin(t / 3 + i * 2) * 20, (i % 2 ? base : top + 6) - (i * 3) % 8, 6, 5); }
      }
    }
    if (b.act === 'flames') for (const x of b.marks) { // Fallspuren
      g.save(); g.globalAlpha = 0.45 + Math.sin(t / 3) * 0.25; g.setLineDash([7, 7]); g.lineDashOffset = -t; line(g, '#ff3b1f', 3, [[x, 0], [x, H - 16]]); g.restore();
      g.fillStyle = '#ff3b1f'; oval(g, x, 12, 7, 7); g.fillStyle = '#ffe14d'; oval(g, x, 13, 4, 4);
    }
    if (b.act === 'bolt') {
      const c = Math.cos(b.angle ?? 0), s = Math.sin(b.angle ?? 0), at = (q) => [b.x + c * q, b.y + s * q], set = b.aim <= LOCK;
      if (b.aim) { g.save(); g.setLineDash(set ? [] : [4, 6]); line(g, set ? (Math.floor(t / 4) % 2 ? '#ff3b1f' : '#ffe600') : '#ffffffcc', set ? 2.6 : 1.8, [at(18), at(400)]); g.restore(); }
      else { const pts = Array.from({ length: 26 }, (_, i) => { const [x, y] = at(16 + i * 15), z = i ? ((i + (t >> 1)) % 2 ? 6 : -6) : 0; return [x - s * z, y + c * z]; }); line(g, C.ink, 9, pts); line(g, '#ffe600', 6, pts); line(g, '#ffffff', 2.4, pts); }
    }
    if (b.act === 'tail') { // Bogen, durch den der Schwanz gleich fegt; der Pfeil zeigt die Richtung
      const [x, y] = bossParts(b)[HIP], R = TAIL_REACH + 6, from = b.angle - SWING, to = b.angle + SWING, hot = b.aim < 30;
      g.save(); g.translate(x, y);
      g.fillStyle = b.doing ? '#ffffff30' : hot && Math.floor(t / 4) % 2 ? '#ff3b1f5c' : '#ff3b1f30'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, from, to); g.closePath(); g.fill();
      g.strokeStyle = b.doing ? '#ffffff' : '#ff3b1f'; g.lineWidth = 2.4; g.setLineDash(b.doing ? [] : [6, 5]); g.beginPath(); g.arc(0, 0, R, from, to); g.stroke(); g.setLineDash([]);
      if (b.aim) { const a = b.angle + b.side * SWING * (1 - (b.aim % 36) / 18); g.rotate(a); g.translate(R * 0.75, 0); g.scale(1, b.side); shape(g, '#ffffff', [[-0.7, -0.6], [0, 0.8], [0.7, -0.6]], 9); }
      g.restore();
    }
    if (b.act === 'wind') { // beim Luftholen strömt es zu ihm hin, dann schräg von ihm weg
      g.save(); g.translate(b.x, b.y); g.rotate(b.angle);
      g.fillStyle = b.aim ? '#ffffff22' : '#ffffff40'; g.beginPath(); g.moveTo(16, -12); g.lineTo(330, -windWidth(330)); g.lineTo(330, windWidth(330)); g.lineTo(16, 12); g.fill();
      for (let i = 0; i < 18; i++) {
        const q = ((i * 53 + t * (b.aim ? -2 : 7)) % 300 + 300) % 300 + 20, y = (((i * 29) % 40) / 20 - 1) * windWidth(q) * 0.85, n = b.aim ? 9 : 26;
        line(g, '#ffffffdd', b.aim ? 1.6 : 3, [[q, y], [q + n, y * (1 + n * 0.3 / windWidth(q))]]);
      }
      g.restore();
    }
    if (b.aim && b.act.startsWith('call')) for (let i = 0; i < 6; i++) { const v = i / 6 * TAU + t / 12, q = bossRadius(b) + 8 + b.aim * 0.5; g.fillStyle = '#7b35e8'; oval(g, b.x + Math.cos(v) * q, b.y + Math.sin(v) * q, 3, 3); }
    if (b.aim && (b.act === 'fan' || b.act === 'pair')) { const r = bossRadius(b); g.strokeStyle = '#ffffffdd'; g.lineWidth = 2.4; g.beginPath(); g.arc(b.x, b.y, r + 4 + b.aim * 0.4, 0, TAU); g.stroke(); }
    if (b.gone && !b.aim && b.t % 26 < 13) { g.fillStyle = '#ffffffaa'; const q = b.t % 26; oval(g, b.x - b.vx * q * 1.4 + 3, b.y - b.vy * q * 1.4, 2.4 - q * 0.14, 2.4 - q * 0.14); } // eine feine Spur
  }
}
