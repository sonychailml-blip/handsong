// Full's own pitch law over every mode, for the engine's parity test (hs-model tuning): imports core/scales.js as Handsong
// Full runs it (read only; the data runner's way of loading core/data in node) and prints one JSON line per view and role:
// {m, key, kc, a, tf, role, d0, d1, o0, o1, v: [f64 bits as 16 hex digits, degree-major]} — and chord lines (below). Run from anywhere:
//   node engine/tools/pitch-table.mjs
import { readFile } from 'node:fs/promises';
const nativeFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  const url = new URL(String(u));
  if (url.protocol !== 'file:') return nativeFetch(u, o);
  try { const txt = await readFile(url, 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(txt), text: async () => txt }; }
  catch (e) { return { ok: false, status: 404, json: async () => { throw e; }, text: async () => '' }; }
};
const say = console.log; console.log = console.info = console.warn = () => {};
const S = await import('../../core/scales.js');
const st = await import('../../core/state.js');
const bits = x => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); return b.getBigUint64(0).toString(16).padStart(16, '0'); };
const out = [];
for (const m of S.SCALES) {
  const n = m.iv.length, ones = S.keyByOneOne(m);
  const cases = [];
  for (const key of [0, 3, 7, 11, 14]) for (const kc of ones ? [0, 17, -50] : [0]) cases.push({ key, kc, a: 440, tf: 'T' });
  for (const a of [415.3, 466.16]) cases.push({ key: 2, kc: 0, a, tf: 'T' });
  if (m.tunable) for (const tf of [0, 2, 7, 11]) for (const key of [0, 5, 9]) cases.push({ key, kc: 0, a: 440, tf });
  for (const c of cases) {
    st.setARef(c.a);
    const v = S.scaleView(m, c.tf, undefined, c.key, c.kc);
    for (const role of ['lead', 'bass']) {
      const f = role === 'lead' ? S.leadFreq : S.bassFreq, vals = [];
      for (let d = -1; d <= n + 2; d++) for (let o = 0; o <= 3; o++) vals.push(bits(f(d, o, v)));
      out.push(JSON.stringify({ m: m.id, key: c.key, kc: c.kc, a: c.a, tf: c.tf, role, d0: -1, d1: n + 2, o0: 0, o1: 3, v: vals }));
    }
  }
}
// chords: Full's live path (gestures → eng): root index of the degree, the type that sounds there (chordAtRoot), chordFreqsAt.
// One line per view, chord mode and type (or the rule with/without the seventh): {c:1, …, cm, fam, lab, sev, v: [[bits…] per (degree, register)]}.
for (const m of S.SCALES) {
  if (m.noChords) continue;
  const n = m.iv.length, ones = S.keyByOneOne(m), cms = m.chordModes ? m.chordModes.map(x => x.id) : [undefined];
  const cases = [];
  for (const key of [0, 7, 14]) for (const kc of ones ? [0, 17] : [0]) cases.push({ key, kc, a: 440, tf: 'T' });
  cases.push({ key: 2, kc: 0, a: 415.3, tf: 'T' });
  if (m.tunable) for (const tf of [0, 7]) for (const key of [0, 9]) cases.push({ key, kc: 0, a: 440, tf });
  for (const c of cases) for (const cm of cms) {
    st.setARef(c.a);
    const v = S.scaleView(m, c.tf, cm, c.key, c.kc);
    const kinds = [{ fam: null, lab: null, ty: null, sev: false }, { fam: null, lab: null, ty: null, sev: true }];
    if (S.typedChords(v)) for (const f of S.chordFams(v)) for (const t of f.types) kinds.push({ fam: f.id, lab: typeof t.label === 'string' ? t.label : t.label.en, ty: t.iv, sev: false });
    for (const k of kinds) {
      const vals = [];
      for (let d = -1; d <= n + 1; d++) for (let o = 0; o <= 3; o++) {
        const ti = S.tuningIndexOf(d, v, true);
        vals.push(S.chordFreqsAt(ti, o, v, k.sev, S.chordAtRoot(k.ty, ti, v)).map(bits));
      }
      out.push(JSON.stringify({ c: 1, m: m.id, key: c.key, kc: c.kc, a: c.a, tf: c.tf, cm: cm ?? null, fam: k.fam, lab: k.lab, sev: k.sev, d0: -1, d1: n + 1, o0: 0, o1: 3, v: vals }));
    }
  }
}
// names: Full's labels per view (keys 0, 5, 14; every chord mode): the degree label as Full's grid draws it (the scheme's
// dispatch of views/common.js noteLbl, written with Full's own exported pieces — that module needs a browser), the row
// label, step names, the rule chord's label with and without the seventh. {nm:1, …, lang, deg, row, step0, step, chord, chord7}.
const I = await import('../../core/i18n.js');
for (const m of S.SCALES) {
  const n = m.iv.length, cms = m.chordModes ? m.chordModes.map(x => x.id) : [undefined];
  for (const key of [0, 5, 14]) for (const cm of cms) {
    const v = S.scaleView(m, 'T', cm, key, 0), d = S.namingOf(v).deg, ivx = S.IVX(v);
    const lbl = g => d === 'list' ? S.listLbl(g, v) : d === 'ordinal' ? (ivx[g] % v.edo === 0 ? '\u0422' : String(g + 1)) : S.rowLabel(g, v);
    const degs = [...Array(n + 1).keys()], s0 = -3, steps = [...Array(2 * v.edo + 5).keys()].map(i => i + s0);
    out.push(JSON.stringify({ nm: 1, m: m.id, key, cm: cm ?? null, lang: I.lang, deg: degs.map(lbl), row: degs.map(g => S.rowLabel(g, v)), step0: s0, step: steps.map(x => S.stepName(x, v)),
      chord: degs.slice(0, n).map(g => S.chordLabel(g, v, false)), chord7: degs.slice(0, n).map(g => S.chordLabel(g, v, true)) }));
  }
}
// Full's note bands (the rectangles of views/common.js): per mode its layout, whether it opens in bands, every slot → (degree,
// register) for every window base, and the band under a height with Full's hysteresis (gestures/features.js degHyst) on a grid
// of heights and previous bands. {r:1, m, n, def, L:{k,dup,block,perOct,octaves,rects,hasReg,regBands,bands,notes}, slots:[[[deg,oct]…] per base]}
// and {h:1, rows, H, prev, y0, dy, v:[band…]}.
const F = await import('../../core/gestures/features.js');
for (const m of S.SCALES) {
  const L = S.rectLayout(m), slots = [];
  for (let b = 0; b <= S.rectBaseMax(m); b++) slots.push([...Array(L.notes).keys()].map(g => { const x = S.rectNoteAt(g, S.rectBase(b, m), m); return [x.deg, x.oct]; }));
  out.push(JSON.stringify({ r: 1, m: m.id, n: m.iv.length, def: !!m.rectGrid, L: { k: L.k, dup: L.dup, block: L.block, perOct: L.perOct, octaves: L.octaves, rects: L.rects,
    hasReg: L.hasReg, regBands: L.regBands, bands: L.bands, notes: L.notes }, slots, base9: S.rectBase(9, m), baseN: S.rectBase(-2, m) }));
}
for (const rows of [2, 7, 8, 9, 12, 13]) for (const prev of [-1, ...Array(rows).keys(), rows]) {
  const H = 720, y0 = -10, dy = 0.75, v = [];
  for (let y = y0; y <= H + 10; y += dy) v.push(F.degHyst(y, rows, H, prev));
  out.push(JSON.stringify({ h: 1, rows, H, prev, y0, dy, v }));
}
// Full's theremin over the bands (scales.thereminHz in the rectangles: every grid note an equal share of the height above the
// register band, the pitch straight in cents between neighbours, the nearest note named): per mode, key and register window
// {t:1, m, key, reg, H, y0, dy, v:[[bits of hz, deg, oct]…]} on a grid of heights from the top.
st.setRectPref('rect'); st.setTonicCents(0); st.setARef(440);
for (const m of S.SCALES) for (const key of [0, 7]) for (const reg of [0, 2]) {
  st.setScaleId(m.id); st.setTonic(key);
  const H = 720, y0 = -10, dy = 2.9, base = S.rectBase(reg), v = [];
  for (let y = y0; y <= H + 10; y += dy) { const th = S.thereminHz(y, H, base); v.push([bits(th.hz), th.deg, th.oct]); }
  out.push(JSON.stringify({ t: 1, m: m.id, key, reg, H, y0, dy, v }));
}
st.setRectPref('auto'); st.setScaleId(S.SCALES[0].id); st.setTonic(0);
st.setARef(440);
say(out.join('\n'));
