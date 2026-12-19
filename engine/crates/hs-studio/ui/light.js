// Light's menus over the engine (ENGINE-22): a Light STATE — the mode, key, A4, the field (bands / rows) and each hand's
// function (effects / notes / hold / theremin) and octave — becomes the scene's hands record, and a record made here reads
// back into the state. Pure (no window, no engine): the Play window sends the record with one edit of /hands. The
// assignments are Light's, as the factory scene «Play like Light» holds them: the effects hand grabs delay / vibrato /
// tremolo / brightness on its four fingers (up = more); a playing hand's x is its level (both hands playing: quieter
// toward the centre, LIGHT-6c) and its depth its own reverb. A Light scene: slots lh / rh, sets left / right, a bus per
// hand with a reverb first, the master chain's chorus, tremolo, delay and eq.
export const FNS = ['fx', 'note', 'hold', 'therm'];
export const OCT_MIN = -3, OCT_MAX = 3, A4_MIN = 380, A4_MAX = 480, A4_CHIPS = [432, 440, 442];
const FINGERS = ['index', 'middle', 'ring', 'little'];
const SIDE = { L: 'left', R: 'right' }, PRE = { L: 'lh', R: 'rh' };
const SLIDE = { note: 'step', hold: 'off', therm: 'glide' };

/** Whether a scene has what Light's menus drive (else the menus offer «Play like Light»). */
export function isLightScene(sc) {
  const has = (list, id) => (list || []).some(x => x.id === id);
  const kinds = (sc?.master?.chain || []).map(x => x.kind);
  return has(sc?.slots, 'lh') && has(sc?.slots, 'rh') && has(sc?.sets, 'left') && has(sc?.sets, 'right')
    && ['left', 'right'].every(b => (sc.buses || []).find(x => x.id === b)?.chain?.[0]?.kind === 'reverb')
    && ['chorus', 'tremolo', 'delay', 'eq'].every(k => kinds.includes(k));
}

/** The effects hand's four grabs (Light's colours and order: index delay, middle vibrato, ring tremolo, little brightness). */
// `fxs` −1 … 1 = Light's effect strength (its sensitivity sheet): the grab's gain 1.43 × 2^fxs (0 = Light's own 1.43)
export const FX_GAIN = 1.43;
const gainOf = fxs => fxs ? +(FX_GAIN * Math.pow(2, fxs)).toFixed(4) : FX_GAIN;
function fxControls(H, sc, fxs = 0) {
  const at = k => (sc.master.chain || []).findIndex(x => x.kind === k);
  const spec = [['delay', 'mix', 0.6, 0, 1, 'DLY'], ['chorus', 'depth', 4, 0, 1, 'VIB'], ['tremolo', 'depth', 1, 0, 1, 'TRM'], ['eq', 'high_cut', 22000, 1500, 0.4, 'BRT']];
  return spec.map(([kind, param, from, to, start, name], i) => ({ id: `${PRE[H]}-${FINGERS[i]}`, name: { en: name }, hand: SIDE[H], finger: FINGERS[i], axis: 'y', mode: 'rel',
    gain: gainOf(fxs), start, smooth_ms: 30, targets: [{ fx: `master/${at(kind)}`, param, from, to }] })).filter(c => !c.targets[0].fx.endsWith('/-1'));
}

/** The plays of a playing hand: four fingers in bands (or rows: one note a row, the finger's octave), or one theremin voice. */
function plays(H, st, n) {
  const hs = st[H], mode = { id: st.mode, key: st.key, key_cents: st.key_cents || 0, a4: st.a4 };
  const band = { axis: 'y', layout: 'bands', mode, ...(hs.oct ? { shift: hs.oct } : {}) };
  const row = i => { const lo = (i + hs.oct) * n; return { axis: 'y', flip: true, lo, hi: lo + n, mode }; };
  const one = (finger, field) => ({ id: `${PRE[H]}-${finger}`, hand: SIDE[H], finger, sets: [SIDE[H]], field, vel: { fixed: 0.8 }, slide: SLIDE[hs.fn] });
  if (hs.fn === 'therm') return [one('none', st.field === 'rows' ? row(0) : band)];
  return FINGERS.map((f, i) => one(f, st.field === 'rows' ? row(i) : band));
}

/** Light state + scene (+ the number of degrees a period) → a hands record. */
export function lightRecord(st, sc, n) {
  const playing = ['L', 'R'].filter(H => st[H].fn !== 'fx'), both = playing.length === 2;
  const out = { format: 'handsong/hands', version: 1, id: 'hands.light', name: { en: 'Like Light', ru: 'Как в Light' }, plays: [], controls: [] };
  for (const H of ['R', 'L']) {
    if (st[H].fn === 'fx') { out.controls.push(...fxControls(H, sc, st.fxs || 0)); continue; }
    out.plays.push(...plays(H, st, n));
    // the level: both hands playing — each from the centre outward (quieter toward the centre); one hand — the whole width
    const input = both ? (H === 'R' ? [0.5, 1] : [0, 0.5]) : [0, 1], [from, to] = both && H === 'L' ? [1, 0.05] : [0.05, 1];
    out.controls.push({ id: `${PRE[H]}-volume`, name: { en: 'VOL' }, hand: SIDE[H], axis: 'x', mode: 'abs', input, smooth_ms: 40, start: both && H === 'L' ? 0.4 : 0.6,
      targets: [{ gain: `slot:${PRE[H]}`, from, to }] });
    out.controls.push({ id: `${PRE[H]}-depth`, name: { en: 'REV' }, hand: SIDE[H], axis: 'z', mode: 'abs', smooth_ms: 80, start: 0.5,
      targets: [{ fx: `bus:${SIDE[H]}/0`, param: 'mix', from: 0.6, to: 0.05 }] });
  }
  return out;
}

/** A hands record → the Light state it holds (a record not made by Light's menus reads as close as it can: the right
 *  hand's first play gives the mode; a hand with no play is the effects hand). */
export function readLight(rec) {
  const st = { mode: 'major', key: 0, key_cents: 0, a4: 440, field: 'bands', L: { fn: 'fx', oct: 0 }, R: { fn: 'fx', oct: 0 } };
  const ps = rec?.plays || [];
  for (const H of ['L', 'R']) {
    const mine = ps.filter(p => p.hand === SIDE[H]); if (!mine.length) continue;
    const p = mine[0], fn = Object.keys(SLIDE).find(k => SLIDE[k] === (p.slide || 'off')) || 'hold';
    const rows = p.field?.layout !== 'bands', n = rows ? (p.field.hi - p.field.lo) : 0;
    st[H] = { fn, oct: rows ? (n > 0 ? Math.round(p.field.lo / n) - FINGERS.indexOf(p.finger === 'none' ? 'index' : p.finger) : 0) : (p.field?.shift || 0) };
    if (rows) st.field = 'rows';
  }
  const g = (rec?.controls || []).find(c => /-index$/.test(c.id) && c.mode === 'rel')?.gain;
  st.fxs = g > 0 ? Math.max(-1, Math.min(1, Math.round(100 * Math.log2(g / FX_GAIN)) / 100)) : 0;
  const m = (ps.find(p => p.hand === 'right') || ps[0])?.field?.mode;
  if (m) Object.assign(st, { mode: m.id, key: m.key || 0, key_cents: m.key_cents || 0, a4: m.a4 ?? 440 });
  return st;
}

/** The state with one change (clamped; a hand's octave only while it plays). */
export function change(st, what, v, H) {
  const s = { ...st, L: { ...st.L }, R: { ...st.R } };
  if (what === 'mode') s.mode = v;
  else if (what === 'key') { s.key = ((v % 12) + 12) % 12; s.key_cents = 0; }
  else if (what === 'a4') s.a4 = Math.max(A4_MIN, Math.min(A4_MAX, Math.round(+v || 440)));
  else if (what === 'field') s.field = v === 'rows' ? 'rows' : 'bands';
  else if (what === 'fn' && FNS.includes(v)) s[H].fn = v;
  else if (what === 'oct') s[H].oct = Math.max(OCT_MIN, Math.min(OCT_MAX, v | 0));
  else if (what === 'fxs') s.fxs = Math.max(-1, Math.min(1, Math.round(100 * (+v || 0)) / 100));
  return s;
}

// Light's sound sheet: the groups in Light's order (lead · keys · winds · strings · pads · bass · more), a group from a timbre's
// id family; the person's own timbres (u.*) last. A bass plays an octave lower: picking one moves the hand's octave to −1, and
// leaving it moves it back — only while the octave is still the old sound's own (an octave the person chose stays; Light's rule).
export const SOUND_GROUPS = [
  { id: 'lead', en: 'Lead', ru: 'Лид' }, { id: 'keys', en: 'Keys', ru: 'Клавишные' }, { id: 'winds', en: 'Winds', ru: 'Духовые' },
  { id: 'strings', en: 'Strings', ru: 'Струнные' }, { id: 'pads', en: 'Pads', ru: 'Пэды' }, { id: 'bass', en: 'Bass', ru: 'Бас' },
  { id: 'other', en: 'More', ru: 'Ещё' }, { id: 'mine', en: 'Mine', ru: 'Мои' }];
const FAMILY = { lead: 'lead', keys: 'keys', winds: 'winds', strings: 'strings', pad: 'pads', air: 'pads', bass: 'bass' };
export const soundGroup = id => /^u\./.test(id || '') ? 'mine' : FAMILY[String(id || '').split('.')[0]] || 'other';
export const soundOct = id => soundGroup(id) === 'bass' ? -1 : 0;
/** The state after hand `H` changes its sound from `from` to `to` (only the octave can change). */
export function pickSound(st, H, from, to) {
  return st[H].oct === soundOct(from) ? change(st, 'oct', soundOct(to), H) : st;
}
