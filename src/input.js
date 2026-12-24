// Eingabe von Touch, Tastatur und Gamepad, zusammengeführt zu: laufen, springen, pusten.
const KEYS = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', ArrowUp: 'jump', Space: 'blow', Enter: 'blow',
};
const DEAD = 9, REACH = 40;

/** Welcher Knopf ist gemeint? Es zählt der nähere, denn der Daumen trifft selten genau. */
export const nearerPad = (x, y, jump, blow) =>
  Math.hypot(x - jump.x, y - jump.y) - jump.r <= Math.hypot(x - blow.x, y - blow.y) - blow.r ? 'jump' : 'blow';

export function createInput({ layer, stick, padJump, padBlow, onDevice, onPause }) {
  const keys = new Set(), touches = new Map(), edge = { jump: false, blow: false };
  let pads = null, swap = false, active = false, held = { jump: false, blow: false }, padPause = false;

  const show = () => {
    const s = [...touches.values()].find((t) => t.role === 'stick');
    const at = s ? { x: s.ox, y: s.oy } : pads?.stick;
    if (at) { stick.style.left = `${at.x}px`; stick.style.top = `${at.y}px`; }
    stick.style.setProperty('--dx', `${s ? Math.max(-REACH, Math.min(REACH, s.x - s.ox)) * 0.7 : 0}px`);
    const on = (r) => [...touches.values()].some((t) => t.role === r);
    padJump.classList.toggle('on', on('jump')); padBlow.classList.toggle('on', on('blow'));
  };
  const clear = () => { keys.clear(); touches.clear(); edge.jump = edge.blow = false; held = { jump: false, blow: false }; show(); };

  layer.addEventListener('pointerdown', (e) => {
    if (!active || !pads || e.pointerType === 'mouse') return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY, stickSide = (x < innerWidth / 2) !== swap;
    const role = stickSide ? 'stick' : nearerPad(x, y, pads.jump, pads.blow);
    if (role === 'stick' && [...touches.values()].some((t) => t.role === 'stick')) return;
    touches.set(e.pointerId, { role, x, y, ox: x, oy: y });
    if (role !== 'stick') edge[role] = true;
    show();
  });
  addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    t.x = e.clientX; t.y = e.clientY;
    if (t.role === 'stick') { // der Stick wandert mit, so greift ein Richtungswechsel sofort
      if (t.x - t.ox > REACH) t.ox = t.x - REACH;
      if (t.ox - t.x > REACH) t.ox = t.x + REACH;
    } else {
      const role = nearerPad(t.x, t.y, pads.jump, pads.blow);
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
    const out = { left: false, right: false, jump: false, blow: false };
    let pause = false, list = [];
    try { list = navigator.getGamepads?.() ?? []; } catch { /* im Rahmen gesperrt */ }
    for (const p of list) {
      if (!p) continue;
      const b = (i) => !!p.buttons[i]?.pressed;
      out.left ||= p.axes[0] < -0.35 || b(14); out.right ||= p.axes[0] > 0.35 || b(15);
      out.jump ||= b(0); out.blow ||= b(2) || b(1); pause ||= b(9);
    }
    if (pause && !padPause) onPause();
    padPause = pause;
    return out;
  }

  return {
    clear,
    setActive(v) { active = v; clear(); },
    setPads(p, swapped) { pads = p; swap = swapped; show(); },
    /** Einmal pro Bild abfragen, auch in Menüs (Start-Taste am Gamepad). */
    poll() {
      const g = gamepad();
      if (!active) { held = g; return; }
      for (const k of ['jump', 'blow']) if (g[k] && !held[k]) { edge[k] = true; onDevice('keys'); }
      held = g;
    },
    /** Aktueller Stand; ein kurzer Druck geht bis zur nächsten Abfrage nicht verloren. */
    read() {
      const out = { left: held.left, right: held.right, jump: held.jump, blow: held.blow, jumpEdge: edge.jump, blowEdge: edge.blow };
      for (const c of keys) out[KEYS[c]] = true;
      for (const t of touches.values()) {
        if (t.role !== 'stick') out[t.role] = true;
        else if (t.x - t.ox > DEAD) out.right = true;
        else if (t.ox - t.x > DEAD) out.left = true;
      }
      edge.jump = edge.blow = false;
      return out;
    },
  };
}
