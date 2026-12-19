// Full's own pitch law over every mode, for the engine's parity test (hs-model tuning): imports core/scales.js as Handsong
// Full runs it (read only; the data runner's way of loading core/data in node) and prints one JSON line per view and role:
// {m, key, kc, a, tf, role, d0, d1, o0, o1, v: [f64 bits as 16 hex digits, degree-major]}. Run from anywhere:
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
st.setARef(440);
say(out.join('\n'));
