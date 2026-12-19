// The Play window (Light's laws on the Studio's assignments): the camera picture fills the window, mirrored; the note field
// of the hands record over it, drawn in the SAME crop the engine reads positions in (the picture covers the window, the
// hands' x and y are remapped into the visible part); the hands as points (no lines, the tips larger); Light's rings where
// the thumb meets each sounding finger (the outer one grows with the hand's reverb; a released note's rings melt in 0.5 s),
// on the effects hand in its effect's colour, growing with the effect's value; the controls' bars at the edges of their
// hand's side, in the order the fingers are seen (the index bar on the index knuckle's side); while no hand is in view
// (or a menu is open) the controls appear: the key and A4, the scale, and Light's menus — each hand's sound, each hand's
// function and octave, the field. The points are one camera frame with the picture: the tracker hands over the very
// snapshot the hands were found on (as Night and Light, rule #8), so the points never trail the fingers.
import * as T from './tracker.js';
import { isLightScene, lightRecord, readLight, change, FNS, A4_CHIPS, OCT_MIN, OCT_MAX, SOUND_GROUPS, soundGroup, pickSound, soundOct } from './light.js';
import { LIGHT_MODES, LIGHT_GROUPS } from './lightmodes.js';
import { namerOf, semisOf, keyNameIn, octaveOf } from './spelling.js';
import * as HS from './handsetup.js';
import { zOf, sizeOf, CAL } from './handcal.js';
const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const FX = ['#5aa9ff', '#a68bff', '#5fd39a', '#ffd84a'], AMBER = '#ffb44a', CREAM = a => `rgba(246,241,232,${a})`;
const FING = ['index', 'middle', 'ring', 'little'], TIPS = [8, 12, 16, 20], KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const tr = window.tr, nm = n => window.HL.nm(n);
const FN_NAME = () => ({ fx: tr('Effects', 'Эффекты'), note: tr('Notes', 'Ноты'), hold: tr('Hold', 'Ноты с удержанием'), therm: tr('Theremin', 'Терменвокс') });
const RING_FADE_MS = 500, CTL_IDLE_MS = 700;   // Light's: the controls show 0.7 s after the hands leave the view
let REC = null, SCENE = null, LIB = [], LST = null, FIELD = null, FV = null, NAMER = null, MODES = [], OUT = { values: [], sounding: 0, held: [] }, SEEN = 0,
  TRACK = null, VIDEO = null, FRAME = null, SHOWN = [], SHEET = null, ACROSS = { left: 0, right: 0 }, clock = () => performance.now(), was = new Map(), fading = [];

// ---- the crop (Full's coverView, config.js): the video covers the window without distortion, and 12 % of the frame on
// every side stays OUTSIDE the picture (CAM_MARGIN) — a hand on the edge band of the field is still whole in the camera's
// frame and the model keeps it. The engine reads positions inside the visible part; a hand in the margin reads past 0..1
// (not clamped here: only the resulting choice saturates). ----
export const CAM_MARGIN = 0.12;
export const crop = (vw, vh, W, H, M = CAM_MARGIN) => {
  const va = vw / vh, ca = W / H, k = 1 - 2 * M;
  let fw, fh; if (ca >= va) { fw = 1; fh = va / ca; } else { fw = ca / va; fh = 1; }
  fw *= k; fh *= k; return { fw, fh, ox: (1 - fw) / 2, oy: (1 - fh) / 2 };
};
const remap = (C, x, y) => [(x - C.ox) / C.fw, (y - C.oy) / C.fh];
let CROP = { fw: 1, fh: 1, ox: 0, oy: 0 };

const fit = () => { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
addEventListener('resize', () => { fit(); paint(); });

// ---- names ----
const modeOf = id => LIGHT_MODES.find(m => m.id === id) || MODES.find(m => m.id === id);
const modeName = id => { const m = modeOf(id); return m ? (m.names ? nm(m.names) : nm(m)) || m.name || id : id; };
const degreesOf = id => MODES.find(m => m.id === id)?.degrees ?? 7;
// the key as theory spells it in the mode in play (D♭ in major, C♯ in minor), else the plain twelve
const keyLabel = k => { const s = semisOf(FV), i = ((k % 12) + 12) % 12; return (s && keyNameIn(i, FV.mode, s)) || KEYS[i]; };
const degName = (d, fallback) => (NAMER && NAMER(d)) || fallback;

// ---- loading what is in force ----
const pickField = () => { const ps = REC?.plays || []; return (ps.find(p => p.hand === 'right') || ps.find(p => p.hand === 'any') || ps[0])?.field ?? null; };
const load = async () => {
  const pv = await inv('project'); SCENE = pv.scene; LIB = pv.library || [];
  REC = (await inv('hands_view')).record; LST = isLightScene(SCENE) ? readLight(REC) : null; FIELD = pickField();
  FV = FIELD ? await inv('field_view', { field: FIELD }) : null; NAMER = namerOf(FV);
  if (!MODES.length) MODES = await inv('modes').catch(() => []);
  const m = FIELD?.mode;
  $('keyName').textContent = m ? keyLabel(m.key) + (m.key_cents ? ` ${m.key_cents > 0 ? '+' : ''}${m.key_cents}¢` : '') : tr('no notes', 'нет нот');
  $('keyHz').textContent = m ? String(m.a4 ?? 440) : '';
  $('sub').textContent = m ? modeName(m.id) : FIELD ? tr(`${FIELD.steps.length} steps a period`, `${FIELD.steps.length} ступеней в периоде`) : tr('the hands play nothing', 'руки ничего не играют');
  $('light').hidden = !!LST;
  if (SHEET) await openSheet(SHEET);
  paint();
};
addEventListener('focus', () => load());

// ---- changing what is in force (each is one edit, undone by the Studio's undo) ----
const say = s => { const p = $('tip'); p.textContent = s; p.hidden = !s; clearTimeout(say.t); if (s) say.t = setTimeout(() => { p.hidden = true; }, 4000); };
// Light's state → the record → the engine
const applyLight = async st => {
  try { await inv('edit', { path: '/hands', value: lightRecord(st, SCENE, degreesOf(st.mode)) }); }
  catch (e) { say(String(e)); return false; }
  await load(); return true;
};
// any record: the mode, key or A4 of every play's mode field (the scene need not be Light's)
const applyMode = async f => {
  if (LST) return applyLight(f(LST));
  const rec = structuredClone(REC); if (!rec) return false;
  for (const p of rec.plays || []) if (p.field?.mode) { const md = p.field.mode, st = f({ mode: md.id, key: md.key, key_cents: md.key_cents || 0, a4: md.a4 ?? 440, L: { fn: 'fx', oct: 0 }, R: { fn: 'fx', oct: 0 } });
    Object.assign(md, { id: st.mode, key: st.key, key_cents: st.key_cents, a4: st.a4 }); }
  try { await inv('edit', { path: '/hands', value: rec }); } catch (e) { say(String(e)); return false; }
  await load(); return true;
};
const likeLight = async () => {
  try { await inv('project_new', { name: 'like-light', scene: 'scene.light' }); }
  catch { try { await inv('project_open', { name: 'like-light' }); } catch (e) { say(String(e)); } }
  await load();
};

// ---- the menus (sheets) ----
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const item = (label, on, act) => { const b = el('button', 'item' + (on ? ' on' : ''), label); b.onclick = act; return b; };
const closeSheet = () => { SHEET = null; $('sheet').hidden = true; };
const notLight = B => { B.append(el('p', 'note', tr('These menus drive a scene laid out like Light (a sound per hand, effects on the master). This scene is laid out its own way: change it in the Hands and Sound windows, or open «Play like Light».', 'Эти меню управляют сценой, устроенной как Light (свой звук у каждой руки, эффекты на общем выходе). Эта сцена устроена по-своему: меняйте её в окнах «Руки» и «Звук» или откройте «Играть как Light».')),
  item(tr('Play like Light', 'Играть как Light'), false, likeLight)); };
// the lowest note of a hand's four registers and the highest, named (C3 – C6)
const rangeOf = async (st, oct) => {
  const n = degreesOf(st.mode), mf = { id: st.mode, key: st.key, key_cents: st.key_cents, a4: st.a4 };
  const name = async reg => { const hz = await inv('mode_hz', { field: mf, step: reg * n }).catch(() => 0); if (!(hz > 0)) return '—';
    const midi = Math.round(69 + 12 * Math.log2(hz / st.a4)), nm = (NAMER && NAMER(0)) || KEYS[((midi % 12) + 12) % 12]; return nm + octaveOf(midi, nm); };
  return `${await name(oct)} – ${await name(oct + 3)}`;
};
async function openSheet(kind) {
  SHEET = kind; const B = $('sheetBody'); B.replaceChildren(); $('sheet').hidden = false;
  $('sheetTitle').textContent = { key: tr('Key', 'Тональность'), scale: tr('Scale', 'Лад'), sound: tr('Sound', 'Звук'), hands: tr('Hands', 'Руки'), sens: tr('Sensitivity', 'Чувствительность') }[kind];
  const m = FIELD?.mode;
  if (kind === 'key') {
    if (!m) { B.append(el('p', 'note', tr('The hands play no mode here.', 'Здесь руки не играют лад.'))); return; }
    const keys = el('div', 'keys'); for (let i = 0; i < 12; i++) keys.append(item(keyLabel(i), i === ((m.key % 12) + 12) % 12, () => applyMode(s => change(s, 'key', i))));
    const a4 = el('div', 'a4'), v = m.a4 ?? 440; for (const hz of A4_CHIPS) a4.append(item(String(hz), hz === v, () => applyMode(s => change(s, 'a4', hz))));
    a4.append(item('−', false, () => applyMode(s => change(s, 'a4', v - 1))), el('b', null, `${v} Hz`), item('+', false, () => applyMode(s => change(s, 'a4', v + 1))));
    B.append(keys, el('p', 'lbl', 'A4'), a4, el('p', 'note', tr('The pitch of A above middle C. 440 is the standard; 432 and 442 are used by some orchestras and players.', 'Высота ля первой октавы. Стандарт — 440; 432 и 442 используют некоторые оркестры и музыканты.')));
  } else if (kind === 'scale') {
    const pick = id => () => applyMode(s => change(s, 'mode', id));
    for (const gr of LIGHT_GROUPS) { B.append(el('p', 'lbl', nm(gr))); for (const x of LIGHT_MODES.filter(x => x.group === gr.id)) B.append(item(nm(x), m?.id === x.id, pick(x.id))); }
    const more = el('details', 'more'); more.append(el('summary', null, tr(`All of Full's modes (${MODES.length})`, `Все лады Full (${MODES.length})`)));
    const by = new Map(); for (const x of MODES) { if (LIGHT_MODES.some(l => l.id === x.id)) continue; if (!by.has(x.tuning)) by.set(x.tuning, []); by.get(x.tuning).push(x); }
    for (const [tu, list] of by) { more.append(el('p', 'lbl', tu)); for (const x of list) more.append(item(nm(x.names) || x.name, m?.id === x.id, pick(x.id))); }
    if (m && !LIGHT_MODES.some(l => l.id === m.id)) more.open = true;
    B.append(more);
  } else if (kind === 'sound') {
    if (!LST) return notLight(B);
    const playing = ['L', 'R'].filter(H => LST[H].fn !== 'fx'), hands = playing.length ? playing : ['R'];
    const cols = el('div', hands.length > 1 ? 'cols' : '');
    for (const H of hands) {
      const slot = H === 'L' ? 'lh' : 'rh', now = SCENE.slots.find(s => s.id === slot)?.timbre, c = el('div', 'col');
      if (hands.length > 1) c.append(el('h4', null, H === 'L' ? tr('Left hand', 'Левая рука') : tr('Right hand', 'Правая рука')));
      const pick = id => async () => {   // the sound, then Light's bass octave (only while the octave is the old sound's own)
        try { await inv('slot_timbre', { slot, timbre: id }); } catch (e) { say(String(e)); await load(); return; }
        await load(); const next = pickSound(LST, H, now, id); if (next !== LST) await applyLight(next);
        if (SHEET === 'sound') openSheet('sound');
      };
      for (const g of SOUND_GROUPS) {
        const list = LIB.filter(t => soundGroup(t.id) === g.id); if (!list.length) continue;
        const sec = el('div', 'grp'); sec.dataset.group = g.id; sec.append(el('p', 'lbl', nm(g) + (g.id === 'bass' ? tr(' · an octave lower', ' · на октаву ниже') : '')));
        for (const t of list) { const b = item(t.name, t.id === now, pick(t.id)); b.dataset.id = t.id; sec.append(b); }
        c.append(sec);
      }
      cols.append(c);
    }
    B.append(cols);
  } else if (kind === 'hands') {
    if (!LST) return notLight(B);
    const cols = el('div', 'cols');
    for (const H of ['L', 'R']) {
      const c = el('div', 'col'); c.dataset.hand = H; c.append(el('h4', null, H === 'L' ? tr('Left hand', 'Левая рука') : tr('Right hand', 'Правая рука')));
      for (const fn of FNS) { const b = item(FN_NAME()[fn], LST[H].fn === fn, () => applyLight(change(LST, 'fn', fn, H))); b.dataset.fn = fn; c.append(b); }
      const plays = LST[H].fn !== 'fx', o = el('div', 'oct' + (plays ? '' : ' off')), dn = el('button', 'arrow', '▾'), up = el('button', 'arrow', '▴'), r = el('b', null, plays ? '…' : '—');
      dn.disabled = !plays || LST[H].oct <= OCT_MIN; up.disabled = !plays || LST[H].oct >= OCT_MAX;
      dn.onclick = () => applyLight(change(LST, 'oct', LST[H].oct - 1, H)); up.onclick = () => applyLight(change(LST, 'oct', LST[H].oct + 1, H));
      o.append(dn, r, up); c.append(o); cols.append(c);
      if (plays) rangeOf(LST, LST[H].oct).then(t => { r.textContent = t; });
    }
    const seg = el('div', 'seg'); for (const [v, label] of [['bands', tr('Four notes a band', '4 ноты в полосе')], ['rows', tr('One note a row', '1 нота в полосе')]]) seg.append(item(label, LST.field === v, () => applyLight(change(LST, 'field', v))));
    B.append(cols, el('p', 'lbl', tr('The field', 'Поле')), seg, el('p', 'note', tr('Effects: the four fingers grab delay, vibrato, tremolo and brightness — up is more. Notes: a pinched note follows the hand. Hold: each finger keeps its note. Theremin: the pitch glides with the hand. The arrows move a hand\'s notes by an octave.', 'Эффекты: четыре пальца берут эхо, вибрато, тремоло и яркость — вверх больше. Ноты: зажатая нота идёт за рукой. С удержанием: каждый палец держит свою ноту. Терменвокс: высота плавно скользит за рукой. Стрелки сдвигают ноты руки на октаву.')));
  } else if (kind === 'sens') {
    // Light's sheet: the hand set-up's line, the hand travel (this computer's, any scene), the effects' strength (the scene's)
    const row = el('div', 'calrow'), on = HS.calOn(), go = el('button', 'item', on ? HS.TX.again : HS.TX.set);
    row.append(el('span', on ? 'cal-ok' : 'cal-none', on ? HS.TX.ok : HS.TX.none), go); go.onclick = () => { closeSheet(); HS.calStart(); }; B.append(row);
    const slider = (label, lo, hi, v, act, live) => { const w = el('div', 'sl'), r = el('input'); r.type = 'range'; r.min = '-1'; r.max = '1'; r.step = '0.01'; r.value = String(v);
      if (live) r.oninput = () => act(+r.value); else r.onchange = () => act(+r.value);
      const ends = el('div', 'sl-ends'); ends.append(el('span', null, lo), el('span', null, hi)); w.append(el('p', 'lbl', label), r, ends); B.append(w); return r; };
    slider(tr('Hand travel (reverb)', 'Ход руки (ревер)'), tr('Short', 'Короткий'), tr('Long', 'Длинный'), HS.travel(), v => HS.setTravel(v), true).dataset.k = 'travel';
    const fxHand = LST && ['L', 'R'].some(H => LST[H].fn === 'fx');
    if (fxHand) slider(tr('Effects', 'Эффекты'), tr('Softer', 'Мягче'), tr('Stronger', 'Сильнее'), LST.fxs || 0, v => applyLight(change(LST, 'fxs', v)), false).dataset.k = 'fxs';
    else B.append(el('p', 'note', LST ? tr('Effects: no hand plays the effects now (Hands → Effects).', 'Эффекты: сейчас ни одна рука не играет эффекты (Руки → Эффекты).') : tr('Effects: on a scene laid out like Light («Play like Light»).', 'Эффекты: на сцене, устроенной как Light («Играть как Light»).')));
  }
}

// ---- drawing ----
const field = (W, H) => {
  if (!FV) return;
  const lit = new Set(OUT.held.map(h => FV.layout === 'bands' ? h.band : Math.round(h.cell - FIELD.lo)));
  g.textBaseline = 'middle';
  if (FV.layout === 'bands') {
    const seg = H / FV.bands;
    for (let b = 0; b < FV.bands; b++) {
      const y = H - (b + 1) * seg;
      if (b % 2) { g.fillStyle = CREAM(.035); g.fillRect(0, y, W, seg); }
      g.fillStyle = CREAM(.10); g.fillRect(0, Math.round(y), W, 1);
      g.font = `${lit.has(b) ? 600 : 500} ${Math.min(17, seg * .34)}px Inter, sans-serif`; g.fillStyle = lit.has(b) ? AMBER : CREAM(.62);
      const names = b < FV.reg_bands ? FV.names[b] : FV.degs[b].map((d, i) => degName(d, FV.names[b][i]));
      g.fillText(names.join('   '), 14, y + seg / 2);
      if (lit.has(b)) { g.strokeStyle = AMBER; g.lineWidth = 2; g.strokeRect(1, y + 1, W - 2, seg - 2); }
    }
  } else {
    const n = FV.cells.length, ax = FIELD.axis === 'x';
    for (let i = 0; i < n; i++) {
      const j = FIELD.flip ? n - 1 - i : i, a = j / n, s = 1 / n;
      const [x, y, w, h] = ax ? [a * W, 0, s * W, H] : [0, a * H, W, s * H];
      if (i % 2) { g.fillStyle = CREAM(.035); g.fillRect(x, y, w, h); }
      g.font = `${lit.has(i) ? 600 : 500} 15px Inter, sans-serif`; g.fillStyle = lit.has(i) ? AMBER : CREAM(.6);
      const name = degName(FV.cell_degs[i], FV.cells[i]);
      ax ? g.fillText(name, x + 6, H - 18) : g.fillText(name, 14, y + h / 2);
      if (lit.has(i)) { g.strokeStyle = AMBER; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); }
    }
  }
};
// a control's amount 0..1 toward «more» (from its first target's direction) and its reverb-like share (the mix over its most)
const ctlIx = id => (REC?.controls || []).findIndex(c => c.id === id);
const amtOf = i => { const c = REC.controls[i], v = OUT.values[i] ?? c.start, t = c.targets[0]; return t.from <= t.to ? v : 1 - v; };
const shareOf = i => { const c = REC.controls[i], v = OUT.values[i] ?? c.start, t = c.targets[0]; return Math.max(0, Math.min(1, (t.from + (t.to - t.from) * v) / Math.max(t.from, t.to, 1e-9))); };
// the bars' places: the index bar on the side of the index knuckle (LIGHT-27: `across` = index knuckle x − little knuckle x
// on the picture, kept only while the hand does not pinch and past 2 % of the width)
export const barXs = (side, n, W, across) => {
  const xs = Array.from({ length: n }, (_, k) => side === 'left' ? 34 + k * 34 : W - 34 - k * 34).sort((a, b) => a - b);
  return across > 0 ? xs.reverse() : xs;
};
const bars = (W, H, hands) => {
  const ctls = (REC?.controls || []).map((c, i) => ({ c, i })).filter(({ c }) => c.targets.every(t => !t.gain));
  const side = { left: [], right: [] };
  for (const x of ctls) (x.c.hand === 'left' ? side.left : side.right).push(x);
  for (const [s, list] of Object.entries(side)) {
    const h = hands[s === 'left' ? 0 : 1]; if (!h) continue;
    const fingered = list.filter(x => FING.includes(x.c.finger)).sort((a, b) => FING.indexOf(a.c.finger) - FING.indexOf(b.c.finger)), rest = list.filter(x => !FING.includes(x.c.finger));
    const xs = barXs(s, fingered.length, W, ACROSS[s]);
    [...fingered, ...rest].forEach(({ c, i }, k) => {
      const fi = FING.indexOf(c.finger), on = fi < 0 ? true : h.pinch[fi], amt = amtOf(i), col = fi < 0 ? AMBER : FX[fi];
      const x = k < fingered.length ? xs[k] : (s === 'left' ? 34 + k * 34 : W - 34 - k * 34), top = H * .18, hh = H * .62, y = top + hh * (1 - amt);
      g.fillStyle = 'rgba(16,15,14,.55)'; rr(x - 9, top, 18, hh, 9); g.fill();
      g.globalAlpha = on ? 1 : .5; g.fillStyle = col; rr(x - 9, y, 18, top + hh - y, 9); g.fill(); g.globalAlpha = 1;
      g.font = '600 11px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = on ? col : CREAM(.6);
      g.fillText(c.name?.en || c.id, x, top + hh + 8); g.textAlign = 'left';
    });
  }
};
const rr = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const moves = (side, fi) => (REC?.controls || []).findIndex(c => (c.hand === side || c.hand === 'any') && c.finger === FING[fi]);
// Light's two rings (LIGHT-13): inner 16 + 6·volume, outer 26 + 8·volume + 18·reverb, paler with the reverb; melting: fading
// and growing by 8 px over RING_FADE_MS
const ring = (x, y, v, rev, k, grow) => {
  g.globalAlpha = 0.9 * k; g.beginPath(); g.arc(x, y, 16 + 6 * v + grow, 0, 7); g.stroke();
  g.globalAlpha = 0.25 * (1 - 0.5 * rev) * k; g.beginPath(); g.arc(x, y, 26 + 8 * v + 18 * rev + grow, 0, 7); g.stroke();
};
const rings = (P, hands) => {
  const now = clock(), cur = new Map();
  for (const h of OUT.held) {
    const pts = P[h.hand]; if (!pts) continue;
    const side = h.hand ? 'right' : 'left', pre = h.hand ? 'rh' : 'lh', p = (REC?.plays || []).find(x => x.id === h.play);
    const vi = ctlIx(`${pre}-volume`), ri = ctlIx(`${pre}-depth`), v = vi >= 0 ? amtOf(vi) : 0.6, rev = ri >= 0 ? shareOf(ri) : 0;
    const fi = FING.indexOf(p?.finger), [tx, ty] = fi >= 0 ? pts[TIPS[fi]] : pts[4], [hx, hy] = pts[4];
    cur.set(`${side}:${h.play}`, { x: (hx + tx) / 2, y: (hy + ty) / 2, v, rev, col: AMBER });
  }
  hands.forEach((hd, si) => { if (!hd || !P[si]) return; const side = si ? 'right' : 'left';
    hd.pinch.forEach((on, fi) => { const ci = on ? moves(side, fi) : -1; if (ci < 0) return;
      const a = amtOf(ci), [hx, hy] = P[si][4], [tx, ty] = P[si][TIPS[fi]]; cur.set(`${side}:fx${fi}`, { x: (hx + tx) / 2, y: (hy + ty) / 2, v: a, rev: a, col: FX[fi] }); }); });
  for (const [k, r] of was) if (!cur.has(k)) fading.push({ ...r, t0: now });
  was = cur; g.lineWidth = 2.5;
  for (const r of cur.values()) { g.strokeStyle = r.col; ring(r.x, r.y, r.v, r.rev, 1, 0); }
  fading = fading.filter(r => now - r.t0 < RING_FADE_MS);
  for (const r of fading) { const u = (now - r.t0) / RING_FADE_MS; g.strokeStyle = r.col; ring(r.x, r.y, r.v, r.rev, 1 - u, 8 * u); }
  g.globalAlpha = 1;
};
const points = (W, H, hands) => {
  const P = hands.map(h => h?.lm ? h.lm.map(p => { const [x, y] = remap(CROP, 1 - p.x, p.y); return [x * W, y * H]; }) : null);
  P.forEach((pts, si) => { if (!pts) return; const side = si ? 'right' : 'left', hd = hands[si];
    // the knuckles' order for the bars, kept while the hand does not pinch
    const across = pts[5][0] - pts[17][0]; if (!hd.pinch.some(x => x) && Math.abs(across) > 0.02 * W) ACROSS[side] = across;
    pts.forEach(([x, y], i) => { const tip = [4, 8, 12, 16, 20].includes(i), fi = TIPS.indexOf(i), fx = fi >= 0 && hd.pinch[fi] && moves(side, fi) >= 0;
      g.fillStyle = fx ? FX[fi] : CREAM(tip ? .95 : .55); g.beginPath(); g.arc(x, y, tip ? 5.5 : 3, 0, 7); g.fill(); }); });
  rings(P, hands);
};
// one frame: the picture (or a dark ground without a camera), the field, the bars, the points and rings
// `pic`: the snapshot whose hands are drawn (an ImageBitmap; the live video only before the first detection)
function paint(pic = FRAME || VIDEO, hands = SHOWN) {
  const W = innerWidth, H = innerHeight, pw = pic?.videoWidth ?? pic?.width ?? 0, ph = pic?.videoHeight ?? pic?.height ?? 0;
  if (pw && ph) {
    CROP = crop(pw, ph, W, H);
    g.save(); g.translate(W, 0); g.scale(-1, 1);
    g.drawImage(pic, CROP.ox * pw, CROP.oy * ph, CROP.fw * pw, CROP.fh * ph, 0, 0, W, H);
    g.restore(); g.fillStyle = 'rgba(8,7,6,.30)'; g.fillRect(0, 0, W, H);
  } else { const bg = g.createRadialGradient(W / 2, H * .4, 10, W / 2, H / 2, W * .75); bg.addColorStop(0, '#2a221a'); bg.addColorStop(1, '#0c0a08'); g.fillStyle = bg; g.fillRect(0, 0, W, H); }
  field(W, H); bars(W, H, hands); points(W, H, hands);
}

// ---- the camera: positions remapped into the visible crop before the engine reads them ----
// while the hand set-up runs, no hand plays (the engine gets hands out of view)
const gate = f => HS.calBusy() ? { t: f.t, hands: f.hands.map(() => ({ seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] })) } : f;
const side = (r, i) => (r.handedness || r.handednesses)?.[i]?.[0]?.categoryName === 'Left' ? 1 : 0;
const start = async () => {
  $('msg').textContent = tr('starting the camera and the hand model…', 'запускаются камера и модель рук…');
  try {
    VIDEO = Object.assign(document.createElement('video'), { muted: true, playsInline: true });
    TRACK = await T.start(VIDEO, f => {
      for (const h of f.hands) if (h.seen) { [h.x, h.y] = remap(CROP, h.x, h.y); }
      const now = performance.now(), seen = f.hands.some(h => h.seen); if (seen) SEEN = now;
      HS.offerTick(now, seen, f.hands.some((h, i) => h.seen && (!LST || LST[i ? 'R' : 'L'].fn !== 'fx')), !!SHEET);
      return inv('hands_frame', gate(f)).then(o => { OUT = o; });
    }, (r, hs, pic) => {
      if (HS.calBusy()) HS.calFrame(r);
      const sh = [null, null]; (r.landmarks || []).forEach((lm, i) => { const s = side(r, i); if (!sh[s]) sh[s] = { lm, pinch: hs[s].pinch }; });
      SHOWN = sh; FRAME = pic; paint(pic, sh);
    });
    HS.initDepth(TRACK.label); $('msg').textContent = '';
  } catch (e) { $('msg').textContent = tr(`the camera did not start: ${e}`, `камера не запустилась: ${e}`); }
};
// the controls: shown once no hand has been seen for 0.7 s, and while a menu is open (Light's law)
const ctlTick = now => { const away = now - SEEN >= CTL_IDLE_MS || !!SHEET; $('ctl').classList.toggle('off', !away); return away; };
setInterval(() => { ctlTick(performance.now());
  if (TRACK) $('info').textContent = tr(`the hand model: ${TRACK.speed().toFixed(1)} ms a frame · ${OUT.sounding} notes`, `модель рук: ${TRACK.speed().toFixed(1)} мс на кадр · нот: ${OUT.sounding}`); }, 200);

$('key').onclick = () => openSheet('key');
$('sub').onclick = () => openSheet('scale');
$('soundBtn').onclick = () => openSheet('sound');
$('handsBtn').onclick = () => openSheet('hands');
$('sensBtn').onclick = () => openSheet('sens');
HS.wireCal(); HS.initDepth('');
$('sheetX').onclick = closeSheet;
addEventListener('keydown', e => { if (e.key === 'Escape' && SHEET) closeSheet(); });
$('handsWin').onclick = () => inv('open_window', { name: 'hands' });
$('soundWin').onclick = () => inv('open_window', { name: 'sound' });
$('light').onclick = likeLight;
$('langBtn').onclick = () => window.HL.set(window.HL.lang === 'ru' ? 'en' : 'ru');

// ---- self-test (HS_SELFTEST: no camera; the drawing and the crop checked on synthetic frames; the menus through the engine) ----
const selftest = async () => {
  // Full's numbers: a 4:3 frame in a 16:9 window shows 0.76 of the width and 0.57 of the height; the picture's top edge
  // is frame y 0.215; CONTROL: without the margin the whole width would show
  const bad = [], C = crop(640, 480, 1600, 900), [cx, cy] = remap(C, .5, .5), [, ty] = remap(C, .3, .215), C0 = crop(640, 480, 1600, 900, 0);
  if (!(Math.abs(C.fw - .76) < 1e-12 && Math.abs(C.fh - .57) < 1e-12 && cx === .5 && cy === .5 && Math.abs(ty) < 1e-12 && C0.fw === 1)) bad.push(`crop ${JSON.stringify(C)} ${cx} ${cy} ${ty}`);
  const major = { axis: 'y', layout: 'bands', mode: { id: 'major', key: 0, key_cents: 0, a4: 440 }, base_hz: 261.6255653005986, period_cents: 1200, steps: [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100], lo: 0, hi: 12, rows: 1, row_axis: 'y', row_shift: 12 };
  const fv = await inv('field_view', { field: major }), f31 = await inv('field_view', { field: { ...major, mode: { ...major.mode, id: 'edo31-full' } } });
  if (!(fv.bands === 8 && fv.k === 4 && fv.names[0].join(' ') === 'C D E F' && fv.names[1].join(' ') === 'G A B C')) bad.push(`major bands ${JSON.stringify(fv.names.slice(0, 2))}`);
  if (!(f31.reg_bands === 1 && f31.bands === 9 && f31.names[0][0] === 'register')) bad.push(`31 bands ${f31.bands} ${f31.reg_bands}`);
  // theory names (Light's spelling): D♭ major's bands D♭ E♭ F G♭ / A♭ B♭ C D♭; Pythagorean keeps Full's names; CONTROL: Full's
  // own label of the first note is not D♭ (the plain twelve)
  const fdb = await inv('field_view', { field: { ...major, mode: { ...major.mode, key: 1 } } }), ndb = namerOf(fdb);
  const spelled = ndb && fdb.degs[0].map(ndb).join(' ') === 'D♭ E♭ F G♭' && fdb.degs[1].map(ndb).join(' ') === 'A♭ B♭ C D♭';
  const pyth = namerOf(await inv('field_view', { field: { ...major, mode: { ...major.mode, id: 'pythagorean' } } }));
  if (!(spelled && pyth === null && fdb.names[0][0] !== 'D♭')) bad.push(`spelling ${ndb && fdb.degs[0].map(ndb)} pyth ${pyth} full ${fdb.names[0][0]}`);
  // the lit band: band 2 outlined in amber; CONTROL: with band 5 held, band 2's edge is not
  // a fully amber device pixel within ±3 device pixels of (x, y) (a 2-px line falls between pixels on a scaled screen)
  const colAt = (x, y, ok) => { const k = devicePixelRatio || 1, d = g.getImageData(Math.round(x * k) - 3, Math.round(y * k) - 3, 7, 7).data;
    for (let i = 0; i < d.length; i += 4) if (ok(d[i], d[i + 1], d[i + 2])) return true; return false; };
  const amberAt = (x, y) => colAt(x, y, (r, gg, b) => r > 200 && gg > 140 && gg < 200 && b < 110);
  const warmAt = (x, y) => colAt(x, y, (r, gg, b) => r > 80 && r > b + 40 && gg > b + 15);
  const W = innerWidth, H = innerHeight, seg = H / 8, edge = H - 3 * seg + 1;
  const keep = [FIELD, FV, OUT, REC, NAMER]; FIELD = major; FV = fv; NAMER = namerOf(fv);
  OUT = { values: [], sounding: 0, held: [{ play: 't', hand: 1, band: 2, cell: 0 }] }; paint(null, []); const lit = amberAt(W / 2, edge);
  OUT = { values: [], sounding: 0, held: [{ play: 't', hand: 1, band: 5, cell: 0 }] }; paint(null, []); const ctl = amberAt(W / 2, edge);
  if (!lit || ctl) bad.push(`lit band ${lit} control ${ctl}`);
  // Light's rings: a sounding index ringed in amber halfway between thumb and tip (radius 16 + 6 · 0.6); after release the
  // ring melts from the release — at 250 ms half-faded (tinted, no longer full amber) 4 px out, at 500 ms gone
  const lm = Array.from({ length: 21 }, () => ({ x: .5, y: .5, z: 0 })); lm[4] = { x: .4, y: .4, z: 0 }; lm[8] = { x: .4, y: .2, z: 0 };
  REC = { plays: [{ id: 't', hand: 'right', finger: 'index', field: major }], controls: [] }; CROP = { fw: 1, fh: 1, ox: 0, oy: 0 };
  let t = 1000; clock = () => t; was = new Map(); fading = [];
  const rx = (1 - .4) * W + 16 + 6 * .6, ry = .3 * H;
  OUT = { values: [], sounding: 1, held: [{ play: 't', hand: 1, band: 2, cell: 0 }] }; paint(null, [null, { lm, pinch: [true, false, false, false] }]); const ringOn = amberAt(rx, ry);
  OUT = { values: [], sounding: 0, held: [] }; t = 1100; paint(null, [null, { lm, pinch: [false, false, false, false] }]);   // released: the melting begins
  t = 1350; paint(null, []); const half = fading.length === 1 && warmAt(rx + 4, ry) && !amberAt(rx + 4, ry);
  t = 1600; paint(null, []); const gone = fading.length === 0 && !warmAt(rx + 8, ry) && !warmAt(rx, ry);
  if (!(ringOn && half && gone)) bad.push(`rings on ${ringOn} melting ${half} gone ${gone}`);
  clock = () => performance.now(); was = new Map(); fading = [];
  // the bars' order: the index bar on the side of the index knuckle; CONTROL: the knuckles the other way round
  const xsL = barXs('left', 4, 1000, 30), xsR = barXs('left', 4, 1000, -30);
  if (!(xsL[0] === 136 && xsL[3] === 34 && xsR[0] === 34 && xsR[3] === 136)) bad.push(`bar order ${xsL} / ${xsR}`);
  [FIELD, FV, OUT, REC, NAMER] = keep; await load();
  // the engine's held notes: the record in force plays on a right-hand pinch and ends on release
  const pinch = on => ({ t: performance.now() / 1000, hands: [{ seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] }, { seen: true, x: .5, y: .5, z: .5, pinch: [on, false, false, false] }] });
  const o1 = await inv('hands_frame', pinch(true)), o2 = await inv('hands_frame', pinch(false));
  if (!(o1.held.length >= 1 && o1.held[0].hand === 1 && o1.sounding > 0 && o2.held.length === 0)) bad.push(`held ${JSON.stringify(o1.held)} → ${JSON.stringify(o2.held)}`);
  // the frame pump: the picture drawn is the very snapshot the hands were found on; a stale snapshot is dropped and closed;
  // the one shown before is closed once the next is shown. CONTROL: the old way (the live source at drawing time, the
  // camera having moved on during the detection) draws another frame than it detected
  const pumpRun = live => {
    const mk = k => ({ k, closed: false, close() { this.closed = true; } }), seen = [], drawn = [];
    let cam = null; const P = T.pump(b => { seen.push(b); cam = mk(b.k + 0.5); return { landmarks: [] }; }, (r, pic) => drawn.push(pic), live ? { live: () => cam } : {});
    const A = mk(1), B = mk(2), C = mk(3); P.offer(1, A); P.offer(3, C); P.offer(2, B);
    return { same: seen.length === 2 && drawn.length === 2 && seen.every((b, i) => drawn[i] === b), staleClosed: B.closed && !seen.includes(B), prevClosed: A.closed && !C.closed, st: P.stats() };
  };
  const pr = pumpRun(false), pc = pumpRun(true);
  if (!(pr.same && pr.staleClosed && pr.prevClosed && pr.st.dropped === 1 && !pc.same)) bad.push(`pump ${JSON.stringify(pr)} control ${JSON.stringify(pc)}`);
  // the snapshot is what is painted: a red picture fills the window
  const red = new OffscreenCanvas(64, 48), rg = red.getContext('2d'); rg.fillStyle = '#f00'; rg.fillRect(0, 0, 64, 48);
  const bmp = await createImageBitmap(red), keepF = [FIELD, FV]; FV = null; paint(bmp, []);
  const px = g.getImageData(Math.round(innerWidth * (devicePixelRatio || 1) / 2), 5, 1, 1).data; bmp.close(); [FIELD, FV] = keepF;
  if (!(px[0] > 150 && px[1] < 40 && px[2] < 40)) bad.push(`snapshot not painted ${[...px]}`);
  // the sensitivity (ENGINE-24): the plain depth law kept to the bit at travel 0 without a set-up; the travel moves the far end;
  // the hand set-up through its own button on synthetic hands — a still hand at size 0.3 remembered (near = 1, past its
  // far end, 0.40 of it, = 0; after it the hands play again), CONTROL: a moving hand never passes; the offer after a minute of playing once the hands leave, CONTROL:
  // not while a sheet is open; the set-up mutes the hands; the controls show 0.7 s after the hands leave. The window's
  // storage is put back afterwards.
  {
    const hand = (size, k = 0) => { const j = 0.0005 * Math.sin(k), sz = size * (1 + 0.002 * Math.sin(1.7 * k)), cx = .5 + j, cy = .75;
      return Array.from({ length: 21 }, (_, i) => i === 0 ? { x: cx, y: cy } : i === 9 ? { x: cx, y: cy - sz } : (a => ({ x: cx + 0.6 * sz * Math.cos(a) * ((i % 4) + 1) / 4, y: cy - sz * 0.5 - 0.5 * sz * Math.sin(-a) * ((i % 5) + 1) / 5 }))((i / 21) * Math.PI - Math.PI)); };
    let miss = 0; for (let i = 0; i <= 400; i++) { const lm = hand(i / 1000); if (zOf(lm, {}, 0, { travel: 0 }) !== T.features(lm, null).z) miss++; }
    const zAt = (size, d) => zOf(hand(size), {}, 0, d);
    if (miss || zAt(.08, { travel: 0 }) !== 0 || Math.abs(zAt(.08, { travel: 1 }) - .5) > 1e-12 || Math.abs(zAt(.175, { travel: 0 }) - .5) > 1e-12 || Math.abs(zAt(.175, { travel: -1 })) > 1e-12)
      bad.push(`depth law: ${miss} sizes off the plain law, travel 1 at 0.08 → ${zAt(.08, { travel: 1 })}, travel −1 at 0.175 → ${zAt(.175, { travel: -1 })}`);
    const kept = HS.keptDbg(); HS.restoreDbg([null, null]);
    try {
      const settle = (size, cal) => { const st = {}; let z = 0; for (let k = 0; k < 90; k++) z = zOf(hand(size, k), st, k * 33, { travel: 0, cal }); return z; };
      const feed = (sizeAt, ms = 3000) => { const t0 = performance.now(), said = new Set(); for (let k = 0; k * 33 <= ms && HS.calBusy(); k++) { HS.calFrame({ landmarks: [hand(sizeAt(k), k)] }, t0 + k * 33); said.add($('calText').textContent); } return said; };
      await openSheet('sens'); const go = $('sheetBody').querySelector('.calrow .item'), was = go?.textContent; go?.click();
      const muted = gate({ t: 1, hands: [{ seen: true, x: .5, y: .5, z: .5, pinch: [true, false, false, false] }, { seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] }] });
      if (!(was === HS.TX.set && HS.calBusy() && $('cal').dataset.kind === 'measure' && SHEET === null && !muted.hands[0].seen)) bad.push(`set-up start: «${was}», busy ${HS.calBusy()}, «${$('cal').dataset.kind}», muted ${!muted.hands[0].seen}`);
      const said = feed(k => k % 2 ? .27 : .33);
      const moving = [$('cal').dataset.kind, said.has(HS.TX.still), HS.calOn()]; HS.calCancel();
      if (!(moving[0] === 'measure' && moving[1] && !moving[2] && $('cal').hidden)) bad.push(`CONTROL: a moving hand ${JSON.stringify(moving)}`);
      HS.calStart(); feed(() => .3);
      const cal = T.depthNow().cal, nearZ = settle(.3, cal), farZ = settle(.3 * (CAL.farRatio - .02), cal), open = gate({ t: 1, hands: [{ seen: true }] });
      if (!($('cal').dataset.kind === 'done' && HS.calOn() && cal && Math.abs(cal.near - .3) < .002 && nearZ === 1 && farZ === 0 && open.hands[0].seen === true))
        bad.push(`set-up: «${$('cal').dataset.kind}», on ${HS.calOn()}, near ${cal?.near}, z near ${nearZ}, far ${farZ}`);
      $('calGo').click(); if (!$('cal').hidden) bad.push('set-up: «OK» left it open');
      // the offer: a minute of playing, then the hands away 1.5 s
      HS.restoreDbg([null, null]);
      const tick = blocked => { let t = 0, any = false; for (; t <= 61000; t += 33) any = HS.offerTick(t, true, true, blocked) || any; for (let u = t; u <= t + 1600; u += 33) any = HS.offerTick(u, false, false, blocked) || any; return any; };
      const blockedOffer = tick(true); HS.restoreDbg([null, null]); const offer = tick(false), kind = $('cal').dataset.kind; HS.show(null);
      if (!(offer && kind === 'offer' && !blockedOffer)) bad.push(`offer: ${offer} «${kind}», CONTROL blocked ${blockedOffer}`);
    } finally { HS.restoreDbg(kept); HS.show(null); }
    const seenWas = SEEN; SEEN = 1000; const ctl = [ctlTick(1699), ctlTick(1700)]; SEEN = seenWas; ctlTick(performance.now());
    if (!(ctl[0] === false && ctl[1] === true)) bad.push(`controls 0.7 s: ${ctl}`);
  }
  // Light's menus through the engine, on the scene «Play like Light»: the record round trip (CONTROL: a changed state reads
  // back changed); both hands notes (mirrored levels; a left pinch sounds the left hand); the right hand a theremin (one
  // voice on any finger); rows an octave up (the index at the bottom = the tonic of register 1); a sound per hand (the other
  // hand's kept) and Light's sound groups with the bass octave; the effects' strength; the key menu's own button spells and sets D♭; twelve edits, twelve undos
  const light = await (async () => {
    const r = [];
    await likeLight(); if (!LST) return ['the scene «Play like Light» did not open as Light'];
    const n = degreesOf('major'), base = { ...LST, mode: 'major', key: 0, key_cents: 0, a4: 440, field: 'bands', L: { fn: 'note', oct: -1 }, R: { fn: 'hold', oct: 1 } };
    const same = s => JSON.stringify([s.mode, s.key, s.a4, s.field, s.L, s.R]);
    const back = readLight(lightRecord(base, SCENE, n)), other = readLight(lightRecord(change(base, 'oct', 0, 'R'), SCENE, n));
    if (same(back) !== same(base) || same(other) === same(base)) r.push(`round trip ${same(back)} vs ${same(base)}`);
    for (const st of [change(change(base, 'field', 'rows'), 'fn', 'therm', 'L'), { ...base, L: { fn: 'fx', oct: 0 } }]) if (same(readLight(lightRecord(st, SCENE, n))) !== same(st)) r.push(`round trip ${same(st)}`);
    const frame = (l, rr2, tt) => ({ t: tt, hands: [l, rr2] }), off = { seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] };
    const at = (x, y, p) => ({ seen: true, x, y, z: .5, pinch: p });
    if (!await applyLight({ ...base, L: { fn: 'note', oct: 0 }, R: { fn: 'note', oct: 0 } })) return [...r, 'both hands notes refused'];
    const vols = REC.controls.filter(c => c.id.endsWith('-volume')).map(c => `${c.hand}:${c.input}:${c.targets[0].from}>${c.targets[0].to}`).sort().join(' ');
    if (REC.plays.length !== 8 || vols !== 'left:0,0.5:1>0.05 right:0.5,1:0.05>1') r.push(`both hands: ${REC.plays.length} plays, ${vols}`);
    let tt = performance.now() / 1000 + 100;
    const s1 = await inv('hands_frame', frame(at(.3, .5, [true, false, false, false]), off, tt)); await inv('hands_frame', frame(off, off, tt += 1));
    if (!(s1.held.length === 1 && s1.held[0].hand === 0)) r.push(`left pinch ${JSON.stringify(s1.held)}`);
    if (!await applyLight({ ...base, L: { fn: 'fx', oct: 0 }, R: { fn: 'therm', oct: 0 } })) return [...r, 'theremin refused'];
    const th = REC.plays.filter(p => p.hand === 'right');
    const t1 = await inv('hands_frame', frame(off, at(.6, .4, [false, false, true, false]), tt += 1)), t2 = await inv('hands_frame', frame(off, at(.6, .4, [true, false, true, true]), tt += 0.05));
    await inv('hands_frame', frame(off, off, tt += 1));
    if (!(th.length === 1 && th[0].finger === 'none' && th[0].slide === 'glide' && t1.held.length === 1 && t2.held.length === 1)) r.push(`theremin ${th.length} plays, held ${t1.held.length}/${t2.held.length}`);
    if (!await applyLight({ ...base, field: 'rows', L: { fn: 'fx', oct: 0 }, R: { fn: 'note', oct: 1 } })) return [...r, 'rows refused'];
    const rp = REC.plays.find(p => p.hand === 'right' && p.finger === 'index'), lo = rp?.field?.lo;
    const k1 = await inv('hands_frame', frame(off, at(.6, .995, [true, false, false, false]), tt += 1)); await inv('hands_frame', frame(off, off, tt += 1));
    if (!(rp && rp.field.layout !== 'bands' && lo === n && k1.held.length === 1 && Math.round(k1.held[0].cell) === n)) r.push(`rows: lo ${lo}, held ${JSON.stringify(k1.held)} (the tonic of register 1 = step ${n})`);
    // the sound sheet: Light's groups in Light's order; a bass picked by its own button lowers the hand an octave (the other
    // hand's sound kept), a lead brings it back; CONTROL: an octave the person chose (+2) stays when a bass is picked
    const slotOf = id => SCENE.slots.find(s => s.id === id).timbre, lhWas = slotOf('lh');
    const until = async (f, ms = 3000) => { for (let i = 0; i < ms / 50 && !f(); i++) await new Promise(res => setTimeout(res, 50)); return f(); };
    const press = async (group, id) => { await openSheet('sound'); const b = $('sheetBody').querySelector(id ? `.item[data-id="${id}"]` : `.grp[data-group="${group}"] .item`); b?.click(); return b?.dataset.id; };
    if (!await applyLight({ ...LST, R: { fn: 'note', oct: 0 } })) return [...r, 'sound: octave 0 refused'];
    await openSheet('sound');
    const order = [...$('sheetBody').querySelectorAll('.grp')].map(g => g.dataset.group).join(' ');
    const want = SOUND_GROUPS.map(g => g.id).filter(g => LIB.some(t => soundGroup(t.id) === g)).join(' ');
    if (order !== want || !$('sheetBody').querySelector('.grp[data-group="lead"] .item[data-id="lead.supersaw"]')) r.push(`sound groups «${order}» (want «${want}»)`);
    const bass = await press('bass'); await until(() => slotOf('rh') === bass && LST?.R.oct === -1);
    if (!(soundGroup(bass) === 'bass' && slotOf('rh') === bass && LST.R.oct === -1 && slotOf('lh') === lhWas)) r.push(`bass: rh ${slotOf('rh')}, octave ${LST?.R.oct}, lh ${slotOf('lh')}`);
    await press('lead', 'lead.supersaw'); await until(() => slotOf('rh') === 'lead.supersaw' && LST?.R.oct === 0);
    if (!(slotOf('rh') === 'lead.supersaw' && LST.R.oct === 0)) r.push(`back to a lead: rh ${slotOf('rh')}, octave ${LST?.R.oct}`);
    if (!await applyLight({ ...LST, R: { fn: 'note', oct: 2 } })) return [...r, 'sound: octave 2 refused'];
    await press('bass'); await until(() => slotOf('rh') === bass); await new Promise(res => setTimeout(res, 400));
    if (!(slotOf('rh') === bass && LST.R.oct === 2 && soundOct(bass) === -1)) r.push(`CONTROL: the chosen octave 2 became ${LST?.R.oct}`);
    closeSheet();
    // the sensitivity sheet: the effects' strength is one edit of the grabs' gain (Light's 2^v: +1 → 2.86); the hand travel
    // is this computer's (no edit; put back)
    await openSheet('sens'); const fxs = $('sheetBody').querySelector('input[data-k="fxs"]'), tr = $('sheetBody').querySelector('input[data-k="travel"]'), trWas = HS.travel();
    if (fxs) { fxs.value = '1'; fxs.dispatchEvent(new Event('change')); } await until(() => LST?.fxs === 1);
    const gains = REC.controls.filter(c => c.mode === 'rel').map(c => c.gain);
    if (tr) { tr.value = '0.5'; tr.dispatchEvent(new Event('input')); } const trNow = [HS.travel(), T.depthNow().travel]; HS.setTravel(trWas);
    if (!(LST?.fxs === 1 && gains.length === 4 && gains.every(x => x === 2.86) && trNow[0] === .5 && trNow[1] === .5)) r.push(`sensitivity: fxs ${LST?.fxs}, gains ${gains}, travel ${trNow}`);
    closeSheet();
    // the key menu: D♭ in major (the menu's own button drives the change)
    await openSheet('key'); const btn = [...$('sheetBody').querySelectorAll('.keys .item')][1], label = btn?.textContent; btn?.click();
    for (let i = 0; i < 40 && !(FIELD?.mode?.key === 1 && $('keyName').textContent === 'D♭'); i++) await new Promise(res => setTimeout(res, 50));   // the whole load: FIELD is set before the label (an await between)
    if (!(label === 'D♭' && FIELD?.mode?.key === 1 && $('keyName').textContent === 'D♭')) r.push(`key menu: «${label}», key ${FIELD?.mode?.key}, shown «${$('keyName').textContent}»`);
    closeSheet();
    for (let i = 0; i < 12; i++) await inv('undo').catch(e => r.push(`undo ${i}: ${e}`));
    return r;
  })();
  bad.push(...light);
  // the languages (ENGINE-25): this window in Russian — the sheet's title, a dock button, the set-up's words, a timbre's name
  // from the program; CONTROL: the same in English
  {
    const words = async () => { await openSheet('sens'); const w = [$('sheetTitle').textContent, $('soundBtn').textContent, HS.TX.set, $('langBtn').textContent]; closeSheet(); return w; };
    const en = await words(); window.HL.setDbg('ru');
    let ru, lib;
    try { ru = await words(); await inv('set_lang', { lang: 'ru', keep: false }); lib = (await inv('project')).library; }
    finally { await inv('set_lang', { lang: 'en', keep: false }); window.HL.setDbg('en'); }
    const libEn = (await inv('project')).library, nameOf = (l, id) => l.find(t => t.id === id)?.name;
    if (!(ru[0] === 'Чувствительность' && ru[1].startsWith('Звук') && ru[2] === 'Настроить' && ru[3].startsWith('English') && nameOf(lib, 'lead.supersaw') === 'Суперпила'
      && en[0] === 'Sensitivity' && en[1].startsWith('Sound') && en[2] === 'Set up' && en[3].startsWith('Русский') && nameOf(libEn, 'lead.supersaw') === 'Supersaw' && document.documentElement.lang === 'en'))
      bad.push(`languages: ru ${JSON.stringify(ru)} ${nameOf(lib, 'lead.supersaw')}, en ${JSON.stringify(en)} ${nameOf(libEn, 'lead.supersaw')}`);
  }
  const fonts = await document.fonts.load('16px Inter').then(f => f.length > 0).catch(() => false); if (!fonts) bad.push('font');
  await inv('win_report', { win: 'play', text: bad.length ? `play window MISMATCH (${bad.join('; ')})`
    : `play window: Full's crop of a 4:3 camera in a 16:9 window (12 % of the frame outside the picture on every side: 0.76 × 0.57 shown, the visible part read back to 0..1), the picture = the very snapshot the hands were found on (a stale one dropped and closed, the old one closed after the next; CONTROL: the live source at drawing time draws another frame), Full's bands of C major named C D E F / G A B C and 31 equal over a register band, D♭ major spelled D♭ E♭ F G♭ / A♭ B♭ C D♭ (Pythagorean keeps Full's names), the held band lit in amber (a held other band leaves it unlit), Light's rings at a sounding finger melting in 0.5 s, the bars in the knuckles' order, the engine's held note on a pinch and none after; Light's menus on «Play like Light»: the record round trip, both hands playing with mirrored levels, a theremin (one voice on any finger), rows an octave up, the sound sheet in Light's groups (a bass an octave lower, a lead back; CONTROL: a chosen octave stays), the effects' strength (one edit, gain 2.86) and the hand travel; the key menu's D♭, twelve undos; the sensitivity: the plain depth law to the bit at travel 0, the travel's far end, the hand set-up through its button (a still hand remembered, near 1 / far 0; CONTROL: a moving hand refused), the offer after a minute of playing (CONTROL: not over a sheet), the set-up mutes the hands, the controls at 0.7 s; the window in Russian (a sheet, a button, the set-up, a timbre's name from the program; CONTROL: English); Light's font: OK` });
};

fit();
(async () => { await window.HL.ready; await load(); if (await inv('selftest')) return selftest().catch(e => inv('win_report', { win: 'play', text: `play window ERROR ${e}` })); start(); })();
