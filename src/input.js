// Eingabe von Touch, Tastatur und Gamepad, zusammengeführt zu: laufen, springen, pusten, Kraft auslösen.
const KEYS = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', ArrowUp: 'jump', Space: 'blow', Enter: 'blow', KeyE: 'power',
};
const DEAD = 9, REACH = 40;

/** Welcher Knopf ist getroffen? Jeder zählt bis einschließlich Rand, die Fläche daneben ist neutral ('none').
 *  now: der Knopf, auf dem der Finger schon liegt. Er bleibt gedrückt, auch wenn der Finger etwas abrutscht. */
export function padAt(x, y, jump, blow, now = 'none') {
  const on = (b) => Math.hypot(x - b.x, y - b.y) <= b.r + 1;
  return on(jump) ? 'jump' : on(blow) ? 'blow' : now;
}

const STICK = 52, JUMP = 46, BLOW = 38, POWER = 29, GAP = 8, LABEL = 6; // LABEL: das Schild unter dem Kraftknopf
/** Plätze der Knöpfe. Die Mittelpunkte wandern mit der Größe k, nichts überlappt sich, auch nicht mit der Pausentaste.
 *  Hochkant liegen Pusten und Springen nebeneinander und der Stick links darüber, quer steht Pusten über Springen.
 *  Nur wenn der Platz gar nicht reicht, werden alle kleiner.
 *  under: Unterkante des Spielfelds (hochkant), side: Rand neben dem Spielfeld (quer), top: Höhe der Statusleiste. */
export function placePads({ w, h, k: wish, portrait, under = 0, side = 0, swap = false, top = 0 }) {
  const pause = { x: swap ? 33 : w - 33, y: 29 + top, r: 23 }; // sie bleibt beim Tauschen der Seiten rechts
  const clear = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r + GAP;
  for (let k = wish; ; k *= 0.98) {
    const r = { stick: STICK * k, jump: JUMP * k, blow: BLOW * k, power: POWER * k + LABEL };
    let jump, blow, stick, power, fits;
    if (portrait) {
      jump = { x: w - r.jump - 10, r: r.jump }; blow = { x: jump.x - r.jump - r.blow - GAP - 1, r: r.blow };
      stick = { x: r.stick + 10, r: r.stick };
      const apart = r.stick + r.blow + GAP + 1, dx = blow.x - stick.x, rise = Math.max(24 * k, dx < apart ? Math.sqrt(apart * apart - dx * dx) : 0);
      jump.y = Math.min(h - r.jump - 12, (under + h + rise) / 2 + 6);
      blow.y = jump.y + 8 * k; stick.y = blow.y - rise;
      power = { x: jump.x - 14 * k, y: jump.y - r.jump - r.power - GAP - 4 * k, r: r.power };
      fits = dx > 0 && stick.y - r.stick >= under && power.y - r.power >= under - 8;
    } else {
      const m = Math.max(58 * k, side / 2);
      jump = { x: w - m, y: h - 74 * k, r: r.jump }; blow = { x: side > 175 * k ? w - m - 6 : w - m, y: h - 177 * k, r: r.blow };
      stick = { x: m + 4, y: h - 92 * k, r: r.stick }; power = { x: stick.x, y: h - 192 * k, r: r.power };
      fits = power.y - r.power >= top;
    }
    const all = [pause, jump, blow, stick, power];
    fits &&= all.every((a, i) => all.slice(i + 1).every((b) => clear(a, b)));
    if (!fits && k > 0.4) continue;
    const flip = (q) => ({ ...q, x: swap ? w - q.x : q.x });
    return { k, jump: flip(jump), blow: flip(blow), stick: flip(stick), power: { ...flip(power), r: POWER * k } };
  }
}

/** Freier Platz außerhalb des Spielfelds für eine Anzeige von width x height (bei k = 1), die keinen der Knöpfe berührt. Sonst null.
 *  Hochkant direkt unter dem Spielfeld, möglichst in der Mitte; quer im rechten Rand unter der Pausentaste. */
export function placeBar({ w, h, portrait, under = 0, side = 0, top = 0, width, height, pads }) {
  const free = (x, y, k) => pads.every((q) => Math.hypot(Math.max(0, Math.abs(q.x - x) - width * k / 2), Math.max(0, Math.abs(q.y - y) - height * k / 2)) >= q.r + 5);
  if (portrait) {
    const k = 1.3, y = under + 8 + height * k / 2, room = w / 2 - width * k / 2 - 8;
    for (let d = 0; d <= room; d += 4) for (const x of [w / 2 + d, w / 2 - d]) if (free(x, y, k)) return { x, y, k };
    return null;
  }
  const k = Math.min(1.3, (side - 12) / width), x = w - side / 2;
  if (k < 0.75) return null;
  for (let y = top + 62 + height * k / 2; y < h - height * k; y += 4) if (free(x, y, k)) return { x, y, k };
  return null;
}

export function createInput({ layer, onDevice, onPause, onMenu }) {
  const keys = new Set(), touches = new Map(), edge = { jump: false, blow: false, power: false };
  let pads = null, swap = false, active = false, shown = null, held = {}, padPause = false;

  const show = () => {
    const s = [...touches.values()].find((t) => t.role === 'stick');
    const at = s ? { x: s.ox, y: s.oy } : pads?.stick;
    const on = (r) => [...touches.values()].some((t) => t.role === r);
    if (!at) return;
    let { x, y } = at;
    for (const q of [pads.blow, pads.power, pads.jump]) if (q) { // der Stick wandert zum Finger, aber nie über einen Knopf
      const d = Math.hypot(x - q.x, y - q.y) || 1, need = q.r + pads.stick.r + 4;
      if (d < need) { x = q.x + (x - q.x) / d * need; y = q.y + (y - q.y) / d * need; }
    }
    shown = { stick: { x, y, dx: s ? Math.max(-REACH, Math.min(REACH, s.x - s.ox)) * 0.7 : 0 }, jump: on('jump'), blow: on('blow') };
  };
  const clear = () => { keys.clear(); touches.clear(); edge.jump = edge.blow = edge.power = false; held = {}; show(); };

  layer.addEventListener('pointerdown', (e) => {
    if (!active || !pads || e.pointerType === 'mouse') return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY, stickSide = (x < innerWidth / 2) !== swap;
    const power = pads.power && Math.hypot(x - pads.power.x, y - pads.power.y) < pads.power.r + 5; // eng, damit man sie nicht aus Versehen auslöst
    const pad = padAt(x, y, pads.jump, pads.blow); // zuerst, denn hochkant reicht Pusten bis in die Stickhälfte
    const role = power ? 'power' : pad === 'none' && stickSide ? 'stick' : pad;
    if (role === 'stick' && [...touches.values()].some((t) => t.role === 'stick')) return;
    touches.set(e.pointerId, { role, x, y, ox: x, oy: y });
    if (role in edge) edge[role] = true;
    show();
  });
  addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    t.x = e.clientX; t.y = e.clientY;
    if (t.role === 'stick') { // der Stick wandert mit, so greift ein Richtungswechsel sofort
      if (t.x - t.ox > REACH) t.ox = t.x - REACH;
      if (t.ox - t.x > REACH) t.ox = t.x + REACH;
    } else if (t.role !== 'power') {
      const role = padAt(t.x, t.y, pads.jump, pads.blow, t.role);
      if (role !== t.role) { t.role = role; edge[role] = true; }
    }
    show();
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (touches.delete(e.pointerId)) show(); });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointerdown', (e) => onDevice(e.pointerType === 'mouse' ? 'keys' : 'touch'), true);
  // iOS: verhindert Zoomen und Scrollen während des Spiels
  layer.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) onPause(); return; }
    const a = KEYS[e.code];
    if (!a || !active || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    onDevice('keys');
    keys.add(e.code);
    if (a in edge) edge[a] = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', clear);

  function gamepad() {
    const out = { left: false, right: false, jump: false, blow: false, power: false };
    let pause = false, list = [];
    try { list = navigator.getGamepads?.() ?? []; } catch { /* im Rahmen gesperrt */ }
    for (const p of list) {
      if (!p) continue;
      const b = (i) => !!p.buttons[i]?.pressed;
      out.left ||= p.axes[0] < -0.35 || b(14); out.right ||= p.axes[0] > 0.35 || b(15);
      out.jump ||= b(0); out.blow ||= b(2) || b(1); out.power ||= b(3); pause ||= b(9);
    }
    if (pause && !padPause) onPause();
    padPause = pause;
    return out;
  }

  return {
    clear,
    /** Was gerade gedrückt ist, zum Malen: { stick: {x, y, dx}, jump, blow }. */
    shown: () => shown,
    /** Der Kraftknopf wurde mit der Maus gedrückt. */
    power() { if (active) edge.power = true; },
    setActive(v) { active = v; clear(); },
    setPads(p, swapped) { pads = p; swap = swapped; show(); },
    /** Einmal pro Bild abfragen, auch in Menüs (Start-Taste am Gamepad). */
    poll() {
      const g = gamepad();
      if (!active) { for (const k of ['left', 'right', 'jump']) if (g[k] && held[k] === false) onMenu(k); held = g; return; }
      for (const k of ['jump', 'blow', 'power']) if (g[k] && !held[k]) { edge[k] = true; onDevice('keys'); }
      held = g;
    },
    /** Aktueller Stand; ein kurzer Druck geht bis zur nächsten Abfrage nicht verloren. */
    read() {
      const out = { left: !!held.left, right: !!held.right, jump: !!held.jump, blow: !!held.blow, jumpEdge: edge.jump, blowEdge: edge.blow, powerEdge: edge.power };
      for (const c of keys) out[KEYS[c]] = true;
      for (const t of touches.values()) {
        if (t.role in edge) out[t.role] = true;
        else if (t.role !== 'stick') continue;
        else if (t.x - t.ox > DEAD) out.right = true;
        else if (t.ox - t.x > DEAD) out.left = true;
      }
      edge.jump = edge.blow = edge.power = false;
      return out;
    },
  };
}
