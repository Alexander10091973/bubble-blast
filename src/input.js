// Eingabe von Touch, Tastatur und Gamepad, zusammengeführt zu: laufen, springen, pusten, Kraft auslösen.
const KEYS = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', ArrowUp: 'jump', Space: 'blow', Enter: 'blow', KeyE: 'power',
};
const DEAD = 9, REACH = 40;

/** Welcher Knopf ist gemeint? Springen nur direkt auf seinem Knopf, denn ein falscher Sprung kostet Herzen.
 *  Pusten auch knapp daneben. Weiter weg passiert nichts ('none').
 *  now: der Knopf, auf dem der Finger schon liegt. Er bleibt, bis der Finger wirklich auf dem anderen ist. */
export function padAt(x, y, jump, blow, now = 'none') {
  const off = (b) => (Math.hypot(x - b.x, y - b.y) - b.r) / b.r; // 0 = Rand, 1 = noch einmal so weit weg
  if (now === 'blow') return off(jump) <= 0 ? 'jump' : now;
  if (now === 'jump') return off(blow) <= 0 ? 'blow' : now;
  return off(jump) <= 0.1 ? 'jump' : off(blow) <= 1.2 ? 'blow' : 'none';
}

export function createInput({ layer, stick, padJump, padBlow, onDevice, onPause, onMenu }) {
  const keys = new Set(), touches = new Map(), edge = { jump: false, blow: false, power: false };
  let pads = null, swap = false, active = false, held = {}, padPause = false;

  const show = () => {
    const s = [...touches.values()].find((t) => t.role === 'stick');
    const at = s ? { x: s.ox, y: s.oy } : pads?.stick;
    if (at) { stick.style.left = `${at.x}px`; stick.style.top = `${at.y}px`; }
    stick.style.setProperty('--dx', `${s ? Math.max(-REACH, Math.min(REACH, s.x - s.ox)) * 0.7 : 0}px`);
    const on = (r) => [...touches.values()].some((t) => t.role === r);
    padJump.classList.toggle('on', on('jump')); padBlow.classList.toggle('on', on('blow'));
  };
  const clear = () => { keys.clear(); touches.clear(); edge.jump = edge.blow = edge.power = false; held = {}; show(); };

  layer.addEventListener('pointerdown', (e) => {
    if (!active || !pads || e.pointerType === 'mouse') return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY, stickSide = (x < innerWidth / 2) !== swap;
    const power = pads.power && Math.hypot(x - pads.power.x, y - pads.power.y) < pads.power.r + 5; // eng, damit man sie nicht aus Versehen auslöst
    const byBlow = Math.hypot(x - pads.blow.x, y - pads.blow.y) < pads.blow.r * 1.5; // hochkant reicht Pusten bis an die Stickhälfte
    const role = power ? 'power' : stickSide && !byBlow ? 'stick' : padAt(x, y, pads.jump, pads.blow);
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
