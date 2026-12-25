// Bildschirm, Menüs und Spieltakt.
import { newGame, step, fireLine, howClose, HURRY, lifeAt, W, H, HEARTS, NO_INPUT, VERSION } from './game.js';
import { ROOMS, WORLDS, PER_WORLD, roomOf } from './level.js';
import { POWERS, CHOICES, CHEST_FIRE } from './powers.js';
import { KINDS, make } from './enemies.js';
import { createInput, placePads, placeBar } from './input.js';
import { botInput } from './bot.js';
import * as art from './art.js';
import * as bossArt from './bossart.js';
import * as audio from './audio.js';
import { setMusic, tempo } from './music.js';
import { keepGame, keptGame, reach, reachedWorld } from './save.js';
import * as online from './online.js';
import { platform, findUpdate, apkUrl, APP_VERSION } from './install.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), ctx = stage.getContext('2d', { alpha: false });
const KEY = 'seifenwerk'; // alter Arbeitstitel; bleibt, damit gespeicherte Fortschritte erhalten sind
const store = { size: 100, swap: false, sound: true, music: true, vib: true, spring: false, design: '', best: 0, tips: 0, god: true };
try { Object.assign(store, JSON.parse(localStorage.getItem(KEY)) ?? {}); } catch { /* kein Speicher: Startwerte */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* geht auch ohne */ } };

const demo = () => { const g = newGame(Date.now(), { room: Math.floor(Math.random() * 9) }); g.player.hearts = 99; return g; };
let game = demo(), mode = 'title', device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
let view = { s: 1, x: 0, y: 0, dpr: 1 }, room = null, sparks = art.createSparks(), pads = null, back = 'title', endWait = 0, painted = null, slide = null; // slide: laufender Raumwechsel
const CROP = 9; // so viel der Seitenwände bleibt unsichtbar, dafür ist auf dem Handy alles größer

const input = createInput({
  layer: $('touch'),
  onDevice(d) { if (d !== device) { device = d; layout(); } },
  onMenu(k) { if (mode === 'pick') nav(k === 'jump' ? 0 : k === 'left' ? -1 : 1); },
  onPause() { if (mode === 'play') openPause(); else if (mode === 'pause') resume(); },
});

/* ---- Aufgehobene Kraft: aussuchen und auslösen ---- */
const KRAFT = { ...POWERS, fire: { name: 'Feuer', text: `${CHEST_FIRE} Feuerkugeln, treffen Endgegner besonders stark` } };
const icon = (cv, kind) => { cv.width = cv.height = 88; const g = cv.getContext('2d'); g.scale(4, 4); art.badge(g, kind, 11, 10.6, 10); };
const showPower = () => !!game.held && mode === 'play' && !game.bonus;
let powerShown = '';
function powerButton() {
  const b = $('powerBtn'), key = showPower() ? game.held : '';
  b.classList.toggle('glow', game.bosses.length > 0);
  if (key === powerShown) return;
  powerShown = key; b.hidden = !key;
  if (key) { icon(b.querySelector('canvas'), key); b.title = b.ariaLabel = `Kraft auslösen: ${KRAFT[key].name}`; }
  layout();
}
$('powerBtn').onclick = () => { input.power(); $('powerBtn').blur(); };
let pickAt = 0;
for (const kind of CHOICES) {
  const b = document.createElement('button'), cv = document.createElement('canvas'), name = document.createElement('b'), text = document.createElement('small');
  icon(cv, kind); name.textContent = KRAFT[kind].name; text.textContent = KRAFT[kind].text; b.dataset.kind = kind;
  b.append(cv, name, text);
  b.onclick = () => {
    if (mode !== 'pick' || performance.now() - pickAt < 600) return; // der Daumen war noch beim Spielen
    step(game, { ...NO_INPUT, pick: kind });
    setMode('play'); game.events.forEach(react); autosave();
  };
  $('choices').append(b);
}
function openPick() {
  pickAt = performance.now();
  $('pickNote').textContent = game.held ? `Du hast noch: ${KRAFT[game.held].name}. Eine neue Kraft ersetzt sie.` : '';
  for (const b of $('choices').children) b.classList.toggle('on', b.dataset.kind === game.held);
  setMode('pick'); keepNow();
}
/** Auswahl mit Pfeiltasten oder Gamepad; 0 = nehmen. */
function nav(d) {
  const list = [...$('choices').children], i = list.indexOf(document.activeElement);
  if (d) list[i < 0 ? 0 : (i + d + list.length) % list.length].focus(); else list[i]?.click();
}
addEventListener('keydown', (e) => {
  if (mode !== 'pick' || e.repeat && (e.preventDefault(), true)) return; // gehaltene Tasten vom Spielen wählen nichts aus
  const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -1, ArrowDown: 1 }[e.code];
  if (d) { e.preventDefault(); nav(d); }
});

/* ---- Aufteilung: Spielfeld immer ganz sichtbar, Finger daneben oder darunter ---- */
const BAR = 40; // so hoch ist der Streifen für die Farbreihenfolge, wenn sonst nirgends Platz ist
function layout(strip = 0) {
  const w = innerWidth, h = innerHeight, touch = device === 'touch', k = store.size / 100;
  const css = getComputedStyle(document.documentElement), inset = (v) => parseFloat(css.getPropertyValue(v)) || 0;
  const probe = $('hud'); // sichere Ränder lassen sich nur über ein Element messen
  probe.className = 'side';
  const top = Math.max(0, parseFloat(getComputedStyle(probe).top) - 12 || inset('--t'));
  const portrait = touch && h > w * 1.05;
  let s, x, y;
  if (portrait) {
    const strip = 52 + top;
    s = Math.min(w / (W - 2 * CROP), (h - strip - 190 * k) / H);
    x = (w - W * s) / 2; y = strip;
  } else {
    s = Math.min(w / W, h / H);
    const sides = (w - W * s) / 2 >= 100;
    if (!sides || strip) s = Math.min(w / W, (h - 54 - top - strip) / H);
    x = (w - W * s) / 2; y = sides && !strip ? (h - H * s) / 2 : 54 + top;
  }
  const side = !portrait && x >= 100 && !strip;
  probe.className = side ? 'side' : 'top';
  const dpr = Math.min(devicePixelRatio || 1, 2.5);
  stage.width = Math.round(w * dpr); stage.height = Math.round(h * dpr);
  const under = y + H * s;
  view = { s, x, y, dpr, w, h };

  const at = placePads({ w, h, k, portrait, under: under + (portrait ? strip : 0), side: portrait ? 0 : x, swap: store.swap, top });
  pads = { ...at, power: showPower() ? at.power : null };
  const power = touch ? at.power : { x: w - 40, y: 96 + top }; // ohne Touch unter der Pausentaste
  $('powerBtn').style.left = `${power.x}px`; $('powerBtn').style.top = `${power.y}px`; $('powerBtn').style.pointerEvents = touch ? 'none' : '';
  $('powerBtn').querySelector('span').textContent = touch ? 'Kraft' : 'E';
  if (game.order && mode !== 'title') { // die Farbreihenfolge steht außerhalb des Spielfelds
    const taken = [...(touch ? [at.jump, at.blow, at.stick] : []), ...(showPower() ? [{ ...power, r: 29 * (touch ? at.k : k) + 6 }] : [])];
    view.bar = strip ? { x: w / 2, y: under + strip / 2, k: 1.2 } : placeBar({ w, h, portrait, under, side: x, top, ...art.orderSize(game.order), pads: taken });
    if (!view.bar) { layout(BAR); return; }
  }
  document.documentElement.style.setProperty('--k', touch ? at.k : k);
  $('touch').hidden = !(touch && mode === 'play');
  input.setPads(pads, store.swap);
  $('keys').textContent = touch
    ? 'Links ziehen zum Laufen, rechts springen und pusten.'
    : 'Laufen: A/D oder Pfeile. Springen: W oder Pfeil hoch. Pusten: Leertaste oder Enter. Kraft: E.';

  paint();
}

/** Raumbild neu zeichnen, wenn sich Raum oder Größe ändert. */
function paint() {
  const px = view.s * view.dpr;
  painted = roomOf(game);
  document.documentElement.style.setProperty('--deep', art.lookOf(painted).side);
  room = document.createElement('canvas');
  room.width = Math.ceil(W * px); room.height = Math.ceil(H * px);
  const g = room.getContext('2d', { alpha: false });
  g.scale(px, px); art.paintRoom(g, painted);
}

/** Farbreihenfolge und Touch-Knöpfe über alles malen, auch neben das Spielfeld. */
function controls() {
  const { s, x, y, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (game.order && view.bar && mode !== 'title' && !slide) art.orderBar(ctx, game.order, game.tick - game.order.since, game.tick, { x: x + W / 2 * s, y: y + 104 * s, k: 2 * s }, view.bar);
  if ($('touch').hidden || !input.shown()) return;
  art.drawPads(ctx, pads, input.shown());
}

function draw() {
  const { s, x, y, dpr } = view, t = game.tick;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (roomOf(game) !== painted) layout(); // malt auch das Raumbild
  ctx.fillStyle = art.lookOf(painted).side; ctx.fillRect(0, 0, stage.width, stage.height);
  ctx.save();
  ctx.setTransform(dpr * s, 0, 0, dpr * s, x * dpr, y * dpr);
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (slide) { // alter Raum wandert nach oben hinaus, der neue rückt nach, der Otter schwebt in einer Blase mit
    const q = slide.t / SLIDE, k = q * q * (3 - 2 * q), p = game.player, x1 = slide.x + (p.x - slide.x) * k, y1 = slide.y + (p.y - slide.y) * k - Math.sin(q * Math.PI) * 30;
    ctx.drawImage(slide.old, 0, -H * k, W, H);
    ctx.drawImage(room, 0, H * (1 - k), W, H);
    art.otter(ctx, { ...p, x: x1, y: y1, vy: 0, safe: 0, ground: false }, slide.t);
    art.film(ctx, x1, y1 - 14, 23, slide.t, false, 1);
    ctx.restore();
    return;
  }
  ctx.drawImage(room, 0, 0, W, H);
  if (game.tub) art.drawTub(ctx, roomOf(game).tub, game.tub, t);
  for (const it of game.items) art.item(ctx, it, t);
  for (const it of game.gifts) art.gift(ctx, it, t);
  for (const f of game.flames) art.drawFlame(ctx, f, t);
  for (const e of game.enemies) if (e.wait < 1e4) art.drawBeing(ctx, e, t, 0, !!game.powers.frost);
  for (const b of game.bosses) bossArt.drawBoss(ctx, b, t, !!game.powers.frost);
  for (const q of game.balls ?? []) art.drawBall(ctx, q, t);
  for (const d of game.drops) art.drawDrop(ctx, d);
  art.otter(ctx, game.player, t); if (game.player.fire) art.drawFires(ctx, game.player, t, fireLine(game));
  for (const b of game.bubbles) art.drawBubble(ctx, b, t);
  for (const q of game.shots) art.drawShot(ctx, q, t);
  bossArt.drawAttacks(ctx, game, t);
  art.drawWater(ctx, game.level, t);
  art.powerBar(ctx, game.powers, POWERS);
  if (game.order) art.orderMarks(ctx, game, t);
  if (mode !== 'title' && !game.bonus) art.wordBar(ctx, game.letters);
  sparks.draw(ctx);
  ctx.restore();
}

/* ---- Anzeige ---- */
const HEART = (on) => `<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8.200A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 10 2.200C22 12 19 15.500 12 21Z" fill="${on ? '#ff3d64' : '#2b164566'}" stroke="#fff6df" stroke-width="2"/></svg>`;
let shown = '', design = false; // design: Räume testen, ohne Fortschritt und Rekord zu ändern
function hud() {
  const key = `${game.player.hearts}|${game.score}|${game.room}|${game.bonus}|${game.lives}|${design}`;
  if (key === shown) return;
  shown = key;
  $('hearts').innerHTML = Array.from({ length: Math.max(HEARTS, game.player.hearts) }, (_, i) => HEART(i < game.player.hearts)).join('');
  $('hearts').ariaLabel = `${game.player.hearts} Herzen`;
  $('score').textContent = game.score.toLocaleString('de-DE');
  $('life').innerHTML = `${HEART(true)}<span>bei ${lifeAt(game.lives ?? 0).toLocaleString('de-DE')}</span>`;
  $('round').textContent = (design ? 'Test: ' : '') + (game.bonus ? 'Geheimraum' : `Raum ${game.room + 1}/${ROOMS.length}`);
}

const buzz = (ms) => { if (store.vib && device === 'touch') try { navigator.vibrate?.(ms); } catch { /* nicht erlaubt */ } };
function react(ev) {
  const real = mode === 'play';
  if (real) audio.play(ev);
  const shine = ['#ffffff', '#ff9be0', '#6fd8ff', '#fff27a'];
  if (ev.type === 'burst') sparks.burst(ev.x, ev.y, 7, ev.r, shine);
  if (ev.type === 'pop') {
    sparks.burst(ev.x, ev.y, 10 + ev.n * 5, ev.r, [...shine, '#ffd766']);
    if (ev.points) sparks.text(ev.x, ev.y, ev.points.toLocaleString('de-DE'), ev.n > 1);
    if (real) buzz(15 + ev.n * 12);
  }
  if (ev.type === 'merge') sparks.text(ev.x, ev.y - 22, `${ev.n} in einer Blase`, false);
  if (ev.type === 'power') { sparks.text(W / 2, 100, `${POWERS[ev.kind].name}!`, true); sparks.text(W / 2, 114, POWERS[ev.kind].text, false); sparks.burst(ev.x, ev.y, 16, 8, ['#ffd766', '#fff3d9']); if (real) buzz(40); }
  if (ev.type === 'sweep') { sparks.burst(ev.x, ev.y, 12, 6, [...shine, '#ffd766']); if (ev.points) sparks.text(ev.x, ev.y - 8, `${ev.points}`, false); }
  if (ev.type === 'hop' && real && store.tips < 3) { store.tips++; save(); sparks.text(ev.x, ev.y - 34, 'Springen halten: weiter hüpfen', false); }
  if (ev.type === 'item') sparks.text(ev.x, ev.y - 6, `${ev.points}`, false);
  if (ev.type === 'escape') sparks.burst(ev.x, ev.y, 12, 12, ['#ff6f59', '#ffffff']);
  if (ev.type === 'hurt') { sparks.burst(ev.x, ev.y, 12, 6, ['#ff6f59', '#fff3d9']); if (real) buzz(80); }
  if (ev.type === 'room') {
    sparks = art.createSparks();
    if (real) {
      const y = game.order ? 142 : 92; // bei einer Farbaufgabe steht darüber groß die Reihenfolge
      sparks.text(W / 2, y, ev.bonus ? 'Geheimraum!' : `Raum ${ev.n}`, true, 130); sparks.text(W / 2, y + 18, ev.name, false, 130);
      if (!ev.bonus && roomOf(game).climb) { sparks.text(W / 2, 126, 'Spring an der Wand und halte Pusten:', false, 240); sparks.text(W / 2, 139, 'Blasen tragen dich hinauf', false, 240); }
      if (!ev.bonus && roomOf(game).tub) { sparks.text(W / 2, 150, 'Puste nicht zu viel,', false, 240); sparks.text(W / 2, 163, 'sonst läuft der Zuber über', false, 240); }
    }
  }
  if (ev.type === 'lastOne') { sparks.text(ev.x, ev.y - 22, 'Grrr!', true, 70); sparks.burst(ev.x, ev.y - 8, 12, 9, ['#ff2f45', '#ffffff']); if (real) buzz(40); }
  if (ev.type === 'hurry') { sparks.text(W / 2, 92, 'Beeil dich!', true, 130); sparks.text(W / 2, 110, 'Alle sind jetzt wütend und schneller', false, 130); if (real) buzz(120); }
  if (ev.type === 'crack') { sparks.burst(ev.x, ev.y, 12, 8, ['#1fd0c8', '#b4fff4', '#ffd93b']); sparks.text(ev.x, ev.y - 14, 'Knack!', false); if (real) buzz(25); }
  if (ev.type === 'letter') sparks.text(ev.x, ev.y - 12, ev.letter, true);
  if (ev.type === 'word') { sparks.text(W / 2, 92, 'SAUBER!', true, 110); sparks.text(W / 2, 110, `Extraherz und ${ev.points.toLocaleString('de-DE')} Punkte`, false, 110); }
  if (ev.type === 'life') { sparks.text(W / 2, 140, 'Extraherz!', true, 110); sparks.text(W / 2, 156, `für ${ev.points.toLocaleString('de-DE')} Punkte`, false, 110); sparks.burst(game.player.x, game.player.y - 14, 16, 10, ['#ff3d64', '#ffffff', '#ffd93b']); if (real) buzz(60); }
  if (ev.type === 'rainAll') { sparks.text(W / 2, 92, 'Alles gesammelt!', true); sparks.text(W / 2, 110, `${ev.points.toLocaleString('de-DE')} extra`, false); }
  if (ev.type === 'orderStep' && ev.n < game.order.kinds.length) { sparks.text(W / 2, 60, 'Super! Jetzt die nächste Farbe', false, 110); if (real) buzz(40); }
  if (ev.type === 'orderFail') sparks.text(W / 2, 60, 'Das war die falsche Farbe', false, 110);
  if (ev.type === 'chest') { sparks.text(W / 2, 122, 'Hol dir die Truhe!', false, 150); sparks.burst(ev.x, ev.y, 20, 12, ['#ffd93b', '#ffffff', '#ff9be0']); }
  if (ev.type === 'chestOpen') { sparks.text(W / 2, 92, 'Schatz!', true, 110); sparks.text(W / 2, 110, `${ev.points.toLocaleString('de-DE')} Punkte und eine Kraft`, false, 110); sparks.burst(ev.x, ev.y, 34, 12, ['#ffd93b', '#ff3d64', '#ffffff', '#35b6ff']); if (real) buzz(120); }
  if (ev.type === 'chain') { sparks.text(ev.x, ev.y - 20, `Kette ${ev.n}`, ev.n > 4); if (real) buzz(20 + ev.n * 6); }
  if (ev.type === 'freed') { sparks.burst(ev.x, ev.y, 14, ev.r, ['#ff2f45', '#ffffff']); sparks.text(ev.x, ev.y - 22, 'Noch nicht dran!', false, 90); if (real) buzz(60); }
  if (ev.type === 'overflow') { sparks.text(ev.x, ev.y - 26, 'Übergelaufen!', false, 100); sparks.burst(ev.x, ev.y, 26, 14, ['#ffffff', '#b9f1ff', '#ffc4ec']); if (real) buzz(80); }
  if (ev.type === 'tubClean') sparks.text(W / 2, 128, `Sparsam gepustet: ${ev.points.toLocaleString('de-DE')} extra`, false, 150);
  if (ev.type === 'picked') sparks.text(W / 2, 128, `${KRAFT[ev.kind].name} aufgehoben`, false, 130);
  if (ev.type === 'unleash') { sparks.text(W / 2, 92, `${KRAFT[ev.kind].name}!`, true, 110); sparks.text(W / 2, 110, ev.kind === 'fire' ? 'Pusten schießt Feuer' : 'Gilt für den ganzen Raum', false, 110); sparks.burst(ev.x, ev.y, 34, 14, ['#ffd93b', '#8a4dff', '#ffffff']); if (real) buzz(100); }
  if (ev.type === 'strike') for (let i = 0; i < 4; i++) sparks.burst(ev.x, ev.y - i * 14, 5, 3, ['#ffe600', '#ffffff']);
  if (ev.type === 'clink') sparks.burst(ev.x, ev.y, 5, 6, ['#ffd93b', '#ffffff']);
  if (ev.type === 'fizzle') sparks.burst(ev.x, ev.y, 8, 10, ['#ff9a2e', '#b9a7a0']);
  if (ev.type === 'foam') sparks.burst(ev.x, ev.y, 6, 20, ['#ffffff', '#b9f1ff']);
  if (ev.type === 'fires') { sparks.text(W / 2, 100, 'Feuer!', true); sparks.text(W / 2, 114, 'Pusten schießt auf den Endgegner', false); sparks.burst(ev.x, ev.y, 16, 8, ['#ff4a2e', '#ffd93b']); if (real) buzz(40); }
  if (ev.type === 'vanish') sparks.burst(ev.x, ev.y, 18, 18, ['#ffffff', '#cfc4ff']);
  if (ev.type === 'bossHeld') { sparks.text(W / 2, 92, 'Eingeschäumt!', true, 90); sparks.text(W / 2, 110, 'Spring hinein!', false, 90); }
  if (ev.type === 'bossPop') { sparks.burst(ev.x, ev.y, 34, ev.r, ['#ff3b5c', '#ffd93b', '#4fd35f', '#35b6ff', '#ffffff']); sparks.text(ev.x, ev.y, ev.points.toLocaleString('de-DE'), true); if (real) buzz(150); }
  if (ev.type === 'clear' && real && !design && ev.world && reach(game.room + 1)) sparks.text(W / 2, 120, `Neuer Startpunkt: Raum ${game.room + 2}`, false, 200);
  if (ev.type === 'clear') sparks.text(W / 2, 100, ev.world ? `Welt ${ev.world} geschafft!` : game.skip ? 'Hui!' : game.bonus ? 'Weiter geht es!' : 'Sauber!', true);
}

/* ---- Menüs ---- */
function setMode(m) {
  mode = m;
  for (const id of ['title', 'pick', 'pause', 'end', 'help', 'design', 'apk', 'top']) $(id).hidden = id !== m;
  $('hud').hidden = m === 'title'; $('pauseBtn').hidden = m !== 'play';
  input.setActive(m === 'play');
  document.activeElement?.blur?.();
  setMusic(store.music && m === 'play');
  if (m === 'title') {
    const kept = keptGame();
    $('start').textContent = kept ? `Weiter in Raum ${kept.room + 1}` : 'Spielen';
    $('fresh').hidden = !kept; $('fresh').textContent = 'Neues Spiel';
  }
  layout();
  shown = ''; hud();
}
/** Partie g beginnen oder fortsetzen. */
function start(g) {
  audio.unlock(); sparks = art.createSparks();
  slide = null; game = g; endWait = 0;
  setMode('play');
  game.events.forEach(react);
  autosave();
}
/** Laufende Partie sichern, damit man jederzeit aufhören kann. Der Design-Modus lässt den Spielstand in Ruhe. */
function autosave() { if (mode === 'play' || mode === 'pick' || (mode === 'pause' && back === 'play')) keepNow(); }
function keepNow() { if (!design) keepGame(game); }
const worldStart = () => (game.phase === 'won' ? 0 : game.room - (game.room % PER_WORLD));
/** Neu am Anfang der Welt, in der es zu Ende ging, ohne Punkte und mit drei Herzen; im Design-Modus wieder im selben Raum. */
const again = () => start(newGame(Date.now(), design ? (game.phase !== 'won' ? { ...game.entry, god: game.god } : { god: game.god }) : { room: worldStart() }));
/** Startpunkt wählen: der Anfang jeder erreichten Welt. */
function openWorlds(note = 'Du beginnst mit drei Herzen und null Punkten.') {
  $('worldNote').textContent = note;
  $('worldList').replaceChildren(...WORLDS.slice(0, reachedWorld() + 1).map((title, i) => {
    const b = document.createElement('button'), name = document.createElement('span'), at = document.createElement('small');
    name.textContent = `Welt ${i + 1}: ${title}`; at.textContent = `ab Raum ${i * PER_WORLD + 1}`;
    b.classList.toggle('on', i === reachedWorld());
    b.append(name, at);
    b.onclick = () => { $('worlds').hidden = true; design = false; start(newGame(Date.now(), { room: i * PER_WORLD })); };
    return b;
  }));
  $('worlds').hidden = false;
}
$('closeWorlds').onclick = () => { $('worlds').hidden = true; };
$('other').onclick = () => openWorlds();
/** Design-Modus: beliebigen Raum testen. */
function test(room) { design = true; start(newGame(Date.now(), { room, god: store.god })); }
function openPause() { $('designBox').hidden = !design || mode === 'title'; back = mode; $('restart').hidden = !design || mode === 'title'; $('leave').hidden = mode === 'title'; $('kept').hidden = design || mode === 'title'; $('pause').querySelector('h2').textContent = mode === 'title' ? 'Einstellungen' : 'Pause'; $('resume').textContent = mode === 'title' ? 'Fertig' : 'Weiter'; setMode('pause'); autosave(); }
function resume() { audio.unlock(); setMode(back); }
/** Rekord merken und in die Bestenliste schicken, auch wenn jemand mitten im Spiel aufhört. */
function keepScore() {
  const record = !design && game.score > store.best;
  if (!design && game.score > 0) online.submit(game.score, game.room + 1);
  if (record) { store.best = game.score; save(); }
  return record;
}
const CHEERS = [["Versuch's nochmal!", 'Nicht aufgeben!', "Gleich nochmal, du schaffst das!"], ['Das war knapp!', 'Da hat nicht viel gefehlt!'], ['Fast geschafft!', 'So nah dran!']];
/** Aufmunterung nach einer Niederlage, passend dazu, wie knapp es war; nie zweimal hintereinander dieselbe. */
let cheered = '';
function cheer() {
  const list = CHEERS[howClose(game)].filter((c) => c !== cheered);
  return (cheered = list[Math.floor(Math.random() * list.length)]);
}
function finish() {
  const won = game.phase === 'won', record = keepScore();
  $('endHead').textContent = won ? 'Die Seifenfabrik ist sauber!' : cheer();
  $('endText').textContent = `${game.score.toLocaleString('de-DE')} Punkte. ` +
    (record ? 'Das ist dein neuer Rekord. ' : `Dein Rekord: ${store.best.toLocaleString('de-DE')}. `) +
    (game.best ? `Vollste Blase: ${game.best}.` : 'Tipp: Spring in die vollen Blasen.');
  $('again').textContent = design && !won ? `Raum ${game.room + 1} nochmal` : `Nochmal ab Raum ${worldStart() + 1}`;
  $('other').hidden = design || !reachedWorld();
  setMode('end');
}
$('start').onclick = () => {
  const kept = keptGame();
  if (!kept && reachedWorld()) { openWorlds(); return; }
  design = false;
  if (kept) kept.player.safe = Math.max(kept.player.safe, 120); // kurz geschützt, bis man sich zurechtfindet
  start(kept ?? newGame(Date.now()));
};
$('fresh').onclick = () => { // erst nachfragen, denn der alte Spielstand geht verloren
  if (reachedWorld()) { openWorlds(`Du beginnst mit drei Herzen und null Punkten. Dein Spiel in Raum ${keptGame().room + 1} geht dabei verloren.`); return; }
  if ($('fresh').textContent === 'Neues Spiel') { $('fresh').textContent = 'Wirklich neu anfangen?'; return; }
  design = false; start(newGame(Date.now()));
};
$('again').onclick = $('restart').onclick = again;
$('leave').onclick = () => { keepScore(); autosave(); slide = null; game = demo(); setMode('title'); };
$('openDesign').onclick = () => {
  if (!$('designList').children.length) ROOMS.forEach((r, i) => { // Vorschaubilder mit allen Wesen
    if (i % PER_WORLD === 0) { const h = document.createElement('h3'); h.textContent = `Welt ${i / PER_WORLD + 1}: ${WORLDS[i / PER_WORLD]}`; $('designList').append(h); }
    const b = document.createElement('button'), cv = document.createElement('canvas'), g = cv.getContext('2d'), name = document.createElement('span');
    cv.width = W; cv.height = H; art.paintRoom(g, r);
    const s = newGame(1, { room: i });
    s.player.safe = 0;
    for (const e of s.enemies) art.drawBeing(g, { ...e, wait: 0 }, 9);
    for (const q of s.bosses) bossArt.drawBoss(g, q, 9);
    art.otter(g, s.player, 9);
    name.textContent = `${i + 1} ${r.name}`;
    b.append(cv, name); b.onclick = () => test(i);
    $('designList').append(b);
  });
  $('design').hidden = false;
};
// Der Design-Modus ist nur zum Testen da: siebenmal schnell auf den Titel tippen zeigt oder versteckt den Knopf auf diesem Gerät.
let taps = 0, lastTap = 0;
// Gemerkt wird die Version, in der er eingeschaltet wurde: Nach jedem Update ist er wieder aus.
const designOn = () => store.design === APP_VERSION;
$('openDesign').hidden = !designOn();
$('title').querySelector('h1').onclick = (e) => {
  taps = e.timeStamp - lastTap < 1200 ? taps + 1 : 1; lastTap = e.timeStamp;
  if (taps < 7) return;
  taps = 0; store.design = designOn() ? '' : APP_VERSION; save();
  $('openDesign').hidden = !designOn();
};
$('closeDesign').onclick = () => { $('design').hidden = true; };
$('nextRoom').onclick = () => test((game.room + 1) % ROOMS.length);
$('prevRoom').onclick = () => test((game.room + ROOMS.length - 1) % ROOMS.length);
for (const id of ['god', 'god2']) { $(id).checked = store.god; $(id).onchange = () => { store.god = $(id).checked; $('god').checked = $('god2').checked = store.god; if (design) game.god = store.god; save(); }; }
for (const [kind, p] of Object.entries(POWERS)) { // im Test jedes Werkzeug sofort holen
  const b = document.createElement('button'), cv = document.createElement('canvas');
  cv.width = cv.height = 88; const g = cv.getContext('2d'); g.scale(4, 4); art.badge(g, kind, 11, 10.6, 10);
  b.title = b.ariaLabel = p.name; b.append(cv);
  b.onclick = () => { game.gifts.push({ id: game.nextId++, kind, x: game.player.x, y: game.player.y, life: 60 }); resume(); };
  $('getPower').append(b);
}
/* Bestenliste: wer einen Spitznamen einträgt, macht mit seinem besten Ergebnis mit. */
const li = (e, place) => {
  const row = document.createElement('li'), cell = (tag, cls, text) => { const c = document.createElement(tag); c.className = cls; c.textContent = text; row.append(c); };
  row.classList.toggle('me', e.me);
  cell('span', 'place', place); cell('span', 'who', e.name); cell('span', 'points', e.score.toLocaleString('de-DE')); cell('small', '', `Raum ${e.room}`);
  return row;
};
let asked = 0;
async function showTop(note = '') {
  const mine = online.me(), turn = ++asked;
  $('top').hidden = false;
  $('joinForm').hidden = !!mine.name; $('rename').hidden = $('leaveTop').hidden = !mine.name; $('joinBtn').textContent = 'Mitmachen';
  $('topNote').textContent = note || 'Wird geladen …';
  try {
    await online.flush();
    const list = await online.top();
    if (turn !== asked) return; // inzwischen neu geöffnet
    $('topList').replaceChildren(...list.map((e, i) => li(e, i + 1)));
    $('topNote').textContent = note || (!list.length ? 'Noch ist niemand eingetragen.'
      : mine.name && !mine.score ? 'Du bist dabei. Dein Eintrag erscheint nach deinem nächsten Spiel.'
        : online.me().open && mine.name ? 'Dein letztes Ergebnis ist noch nicht hochgeladen. Es wird später noch einmal versucht.' : '');
  } catch { if (turn === asked) $('topNote').textContent = 'Die Bestenliste ist gerade nicht erreichbar. Bist du online?'; }
}
for (const b of document.querySelectorAll('.openTop')) { b.hidden = !online.enabled(); b.onclick = () => showTop(); }
$('closeTop').onclick = () => { asked++; $('top').hidden = true; };
$('rename').onclick = () => { $('nick').value = online.me().name ?? ''; $('joinForm').hidden = false; $('rename').hidden = true; $('joinBtn').textContent = 'Speichern'; $('nick').focus(); };
$('joinForm').onsubmit = async (e) => {
  e.preventDefault();
  if (!online.cleanName($('nick').value)) return;
  $('nick').blur();
  if (!online.me().score && store.best) online.submit(store.best, store.open ?? 1); // Rekord aus der Zeit vor der Bestenliste
  await online.join($('nick').value);
  showTop();
};
let sure = 0;
$('leaveTop').onclick = async () => { // zweimal tippen, damit es nicht aus Versehen passiert
  if (Date.now() - sure > 4000) { sure = Date.now(); $('topNote').textContent = 'Tippe noch einmal auf "Eintrag löschen", um deinen Namen und dein Ergebnis zu entfernen.'; return; }
  sure = 0;
  try { await online.leave(); $('nick').value = ''; showTop(); } catch { $('topNote').textContent = 'Das hat nicht geklappt. Bist du online?'; }
};
reach(Math.max(keptGame()?.room ?? 0, (online.me().room ?? 1) - 1, (store.open ?? 1) - 1)); // wie weit man vor den Startpunkten schon war
if (online.enabled()) { online.flush(); addEventListener('online', () => online.flush()); }
$('resume').onclick = resume; $('openSet').onclick = openPause; $('pauseBtn').onclick = openPause;
for (const id of ['openHelp', 'pauseHelp']) $(id).onclick = () => { $('help').hidden = false; $('help').scrollTop = 0; };
$('closeHelp').onclick = () => { $('help').hidden = true; };
$('toTitle').onclick = () => { slide = null; game = demo(); setMode('title'); };
for (const id of ['spring', 'swap', 'sound', 'music', 'vib']) { $(id).checked = store[id]; $(id).onchange = () => { store[id] = $(id).checked; audio.setSound(store.sound); save(); layout(); }; }
$('size').value = store.size; $('size').oninput = () => { store.size = +$('size').value; save(); layout(); };
audio.setSound(store.sound);
for (const [kind, p] of Object.entries(POWERS)) { // Liste der Werkzeuge in der Hilfe
  const li = document.createElement('li'), cv = document.createElement('canvas'), name = document.createElement('b'), g = cv.getContext('2d');
  cv.width = cv.height = 88; g.scale(4, 4); art.badge(g, kind, 11, 10.6, 10);
  name.textContent = p.name;
  li.append(cv, name, ` ${p.text}${p.from === Infinity ? ', nur aus der Schatztruhe' : p.ticks ? `, ${p.ticks / 60} Sekunden` : ''}.`);
  $('powers').append(li);
}
for (const [kind, k] of Object.entries(KINDS)) { // und der Monster
  const li = document.createElement('li'), cv = document.createElement('canvas'), name = document.createElement('b'), g = cv.getContext('2d');
  cv.width = cv.height = 88; g.scale(2.7, 2.7); art.drawBeing(g, { ...make(kind, 1, 15, 1), y: 30, ground: true }, 9);
  name.textContent = k.name;
  li.append(cv, name, ` ${k.text}.`);
  $('monsters').append(li);
}
addEventListener('resize', () => layout());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') openPause(); });
addEventListener('pagehide', autosave);

/* ---- Takt: fest 60 Schritte pro Sekunde, egal wie schnell der Bildschirm ist ---- */
const STEP = 1000 / 60, SLIDE = 70;
let last = 0, rest = 0;
function advance() {
  const dead = game.phase === 'over' || game.phase === 'won';
  if (dead && mode === 'title') game = demo();
  if (slide) { if (++slide.t >= SLIDE) slide = null; input.read(); return; }
  if (game.choosing && mode === 'play') { openPick(); return; }
  const { x, y } = game.player, before = painted;
  step(game, mode === 'title' ? botInput(game) : dead ? NO_INPUT : { ...input.read(), auto: store.spring });
  if (game.events.some((e) => e.type === 'room') && roomOf(game) !== before) slide = { t: 0, old: room, x, y };
  game.events.forEach(react);
  if (game.events.some((e) => ['room', 'hurt', 'unleash', 'over', 'won'].includes(e.type))) autosave(); // ein verlorenes Herz lässt sich nicht durch Schließen zurückholen
  sparks.step();
  // die Musik zieht an, sobald jemand wütend ist, und noch mehr, wenn die Zeit drängt
  if (mode === 'play') tempo(game.time > HURRY ? 1.4 : game.bosses.length || game.enemies.some((e) => e.angry) ? 1.22 : 1);
  if (dead && mode === 'play' && ++endWait > 50) finish();
}
function frame(now) {
  requestAnimationFrame(frame);
  rest = Math.min(rest + (now - last), STEP * 5); last = now;
  input.poll();
  if (mode === 'play' || mode === 'title') while (rest >= STEP && (mode === 'play' || mode === 'title')) { rest -= STEP; advance(); }
  else rest = 0;
  draw(); controls(); hud(); powerButton();
}

/* ---- Als App installieren und offline spielen; nur auf der eigenen Webseite möglich ---- */
const where = platform({ hostname: location.hostname, ua: navigator.userAgent, touch: navigator.maxTouchPoints });
const page = window.top === window && !window.claude; // eigene Webseite oder APK, nicht eingebettet
let offer = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; $('install').hidden = $('pwa').hidden = false; });
addEventListener('appinstalled', () => { $('pwa').hidden = true; if (where !== 'android') $('install').hidden = true; });
const promptPwa = () => { offer?.prompt(); offer = null; $('pwa').hidden = true; };
$('pwa').onclick = promptPwa;
$('install').onclick = () => {
  if (where) $('apk').hidden = false; // Android und App: erst die Anleitung zur APK
  else { promptPwa(); $('install').hidden = true; }
};
$('closeApk').onclick = () => { $('apk').hidden = true; };
$('getApk').href = apkUrl();
if (page && where === 'android' && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) $('install').hidden = false;
if (where === 'app') findUpdate().then((v) => {
  if (!v) return;
  $('install').textContent = $('apkHead').textContent = `Update auf ${v}`;
  $('apkNote').textContent = 'Dein Fortschritt bleibt erhalten.';
  $('getApk').href = apkUrl(v); $('install').hidden = false;
});
// Zurück-Taste der Android-App: true heißt erledigt, false schließt die App
window.gameBack = () => {
  const open = ['help', 'design', 'apk', 'top'].find((id) => !$(id).hidden);
  if (open) $(open).hidden = true;
  else if (mode === 'play') openPause();
  else if (mode === 'pause') resume();
  else if (mode === 'pick') return true; // erst aussuchen
  else if (mode === 'end') $('toTitle').onclick();
  else return false;
  return true;
};
if (page && where !== 'app') try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* dann eben nur online */ }

// Beim Neuladen durch eine neue Version geht die laufende Partie pausiert weiter.
const hot = window.claude?.hot;
function boot(saved) {
  if (saved?.running && saved.game?.v === VERSION) { game = saved.game; design = !!saved.design; back = 'play'; openPause(); back = 'play'; $('leave').hidden = false; $('restart').hidden = !design; $('kept').hidden = design; $('designBox').hidden = !design; $('pause').querySelector('h2').textContent = 'Pause'; $('resume').textContent = 'Weiter'; }
  else setMode('title');
  requestAnimationFrame((t) => { last = t; frame(t); });
}
hot?.snapshot?.(() => ({ game, design, running: mode === 'play' || (mode === 'pause' && back === 'play') }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
