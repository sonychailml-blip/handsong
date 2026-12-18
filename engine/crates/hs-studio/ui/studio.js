// The test window's page: on-screen keys, the project's sound (macros and every effect parameter, undo/redo — each
// change is in the project's journal at once), the round-trip measure, a camera check. Talks to the engine only through
// Tauri commands (inside this program; no network).
const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
const $ = id => document.getElementById(id);
const steps = [0, 2, 4, 5, 7, 9, 11, 12], keys = 'asdfghjk', held = new Map();
const on = k => { if (held.has(k)) return; const id = 1000 + k; held.set(k, id); $('keys').children[k].classList.add('on'); inv('note_on', { id, key: 60 + steps[k], vel: 0.8 }); };
const off = k => { const id = held.get(k); if (id === undefined) return; held.delete(k); $('keys').children[k].classList.remove('on'); inv('note_off', { id }); };
steps.forEach((_, k) => { const b = document.createElement('button'); b.textContent = keys[k].toUpperCase();
  b.onpointerdown = () => on(k); b.onpointerup = b.onpointerleave = () => off(k); $('keys').append(b); });
addEventListener('keydown', e => { const k = keys.indexOf(e.key); if (k >= 0 && !e.repeat) on(k); });
addEventListener('keyup', e => { const k = keys.indexOf(e.key); if (k >= 0) off(k); });
const measure = async () => {
  const t = []; for (let i = 0; i < 500; i++) { const a = performance.now(); await inv('ping', { t: a }); t.push(performance.now() - a); }
  t.sort((a, b) => a - b); const q = p => t[Math.floor(p * (t.length - 1))].toFixed(2);
  return `round trip: median ${q(0.5)} ms · 95 % ${q(0.95)} ms · worst ${q(1)} ms`;
};
// the project: a slider is heard while it moves (preview) and written once when let go (edit)
const fmt = (v, unit) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)) + (unit ? ' ' + unit : '');
const ctl = (name, min, max, value, unit, path) => {
  const row = document.createElement('div'); row.className = 'ctl';
  const lab = document.createElement('span'); lab.textContent = name;
  const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = (max - min) / 400; r.value = value;
  const out = document.createElement('span'); out.textContent = fmt(value, unit);
  r.oninput = () => { out.textContent = fmt(+r.value, unit); inv('preview', { path, value: +r.value }).catch(() => {}); };
  r.onchange = () => act(inv('edit', { path, value: +r.value }));
  row.append(lab, r, out); return row;
};
const draw = v => {
  $('undo').disabled = !v.can_undo; $('redo').disabled = !v.can_redo;
  $('projHow').textContent = v.how ? `· last change: ${v.how}` : '';
  $('projDir').textContent = `project: ${v.dir}` + (v.notes.length ? ` — ${v.notes.join('; ')}` : '');
  $('macros').replaceChildren(...v.macros.map(m => ctl(m.name, 0, 1, m.value, '', m.path)));
  $('chains').replaceChildren(...v.chains.map(c => {
    const d = document.createElement('div'); d.className = 'chain'; const h = document.createElement('h3'); h.textContent = c.label;
    // add an effect at the end of this chain
    const add = document.createElement('select'); add.append(new Option('+ effect', ''), ...v.kinds.map(k => new Option(k, k)));
    add.onchange = () => { if (add.value) act(inv('change', { edit: { op: 'insert', path: c.base + '/chain', at: c.fx.length, value: { kind: add.value } } })); };
    h.append(' ', add); d.append(h);
    c.fx.forEach((f, i) => {
      const e = document.createElement('div'); e.className = 'fx'; const b = document.createElement('b'); b.textContent = f.kind + ' ';
      const btn = (t, title, fn) => { const x = document.createElement('button'); x.className = 'small'; x.textContent = t; x.title = title; x.onclick = fn; return x; };
      if (i > 0) b.append(btn('↑', 'earlier in the chain', () => act(inv('move_fx', { base: c.base, from: i, to: i - 1 }))));
      b.append(btn('×', 'remove', () => act(inv('change', { edit: { op: 'remove', path: c.base + '/chain', at: i } }))));
      e.append(b, ...f.params.map(p => ctl(p.key, p.min, p.max, p.value, p.unit, p.path))); d.append(e);
    });
    return d;
  }));
  return v;
};
const act = p => p.then(draw).then(() => { $('projMsg').textContent = ''; }).catch(e => { $('projMsg').textContent = String(e); });
$('undo').onclick = () => act(inv('undo')); $('redo').onclick = () => act(inv('redo')); $('save').onclick = () => act(inv('save'));
addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'z') { e.preventDefault(); $('undo').click(); } if (e.ctrlKey && (e.key === 'y' || e.key === 'Z')) { e.preventDefault(); $('redo').click(); } });
inv('project').then(draw);
$('ping').onclick = async () => { $('pingOut').textContent = await measure(); };
// self-test: measure, play a muted chord, read the engine's numbers, report and close
(async () => {
  if (!(await inv('selftest'))) return;
  const ping = await measure();
  [0, 4, 7].forEach((st, i) => inv('note_on', { id: 9000 + i, key: 60 + st, vel: 0.8 }));
  await new Promise(r => setTimeout(r, 1500)); const s = await inv('stats');
  [0, 1, 2].forEach(i => inv('note_off', { id: 9000 + i }));
  // the project: a parameter edit (live), a macro edit (live), undo both, redo one — read back each time
  let jr = 'journal: ';
  try {
    const v0 = await inv('project'); const p0 = v0.chains[0].fx[0].params.find(p => p.key === 'mix');
    const a = await inv('edit', { path: p0.path, value: 0.123 }); const m = await inv('edit', { path: v0.macros[1].path, value: 0.9 });
    const got = a.chains[0].fx[0].params.find(p => p.key === 'mix').value;
    const u1 = await inv('undo'); const u2 = await inv('undo'); const r1 = await inv('redo');
    const back = u2.chains[0].fx[0].params.find(p => p.key === 'mix').value, again = r1.chains[0].fx[0].params.find(p => p.key === 'mix').value;
    const ok = Math.abs(got - 0.123) < 1e-6 && a.how === 'live' && m.how === 'live' && Math.abs(back - p0.value) < 1e-6 && Math.abs(again - 0.123) < 1e-6 && u1.macros[1].value === v0.macros[1].value;
    jr += ok ? `edit live, macro live, undo ×2 back to ${back}, redo → ${again}: OK` : `MISMATCH (${got}, ${a.how}, ${m.how}, ${back}, ${again})`;
    await inv('undo');
    // structure: add an effect (a rebuild), move it, undo both — the chain is back as it was
    const keys = v0.chains.find(c => c.base === '/slots/keys'), n0 = keys.fx.length, w0 = (await inv('stats')).swaps;
    const s1 = await inv('change', { edit: { op: 'insert', path: '/slots/keys/chain', at: n0, value: { kind: 'eq' } } });
    const s2 = await inv('change', { edit: { op: 'insert', path: '/slots/keys/chain', at: n0 + 1, value: { kind: 'utility' } } });
    const s3 = await inv('move_fx', { base: '/slots/keys', from: n0 + 1, to: n0 });
    const order = s3.chains.find(c => c.base === '/slots/keys').fx.map(f => f.kind).join(',');
    const t1 = await inv('undo'); await inv('undo'); const t3 = await inv('undo');
    const n3 = t3.chains.find(c => c.base === '/slots/keys').fx.length;
    const sok = s1.how === 'rebuilt' && s2.how === 'rebuilt' && s3.how === 'rebuilt' && order.endsWith('utility,eq') && t1.chains.find(c => c.base === '/slots/keys').fx.map(f => f.kind).join(',').endsWith('eq,utility') && n3 === n0;
    // the rebuilt engine is the one playing: a note sounds in it (3 voices)
    inv('note_on', { id: 9100, key: 64, vel: 0.8 }); await new Promise(r => setTimeout(r, 400)); const st = await inv('stats'); inv('note_off', { id: 9100 });
    const swaps = st.swaps - w0; // six rebuilds = six engines taken over by the audio thread (the exact proof)
    jr += sok && st.voices === 3 && swaps === 6 ? `; structure: add ×2, move, undo ×3 — ${swaps} engines taken over, a note in the newest: ${st.voices} voices: OK` : `; structure MISMATCH (${s1.how} ${order} ${n3}/${n0}, voices ${st.voices}, swaps ${swaps})`;
  } catch (e) { jr += 'ERROR ' + e; }
  inv('report', { text: `[studio selftest] ${ping}; chord: ${s.voices} voices sounding (expect 9 = 3 notes × 3 timbres), engine ${s.sr} Hz, ${s.frames}-frame buffers, load ${s.load.toFixed(1)} %; ${jr}; WebView ${navigator.userAgent.match(/Edg\/[\d.]+/)?.[0] || '?'}` });
})();
$('cam').onclick = async () => {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } }); $('video').srcObject = s;
    let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 3000) $('video').requestVideoFrameCallback(tick); else $('camOut').textContent = `camera: ${(n / 3).toFixed(0)} frames/s`; };
    $('video').requestVideoFrameCallback(tick);
  } catch (e) { $('camOut').textContent = 'camera: ' + e.name; }
};
setInterval(async () => { const s = await inv('stats'); $('stat').textContent = `engine: ${s.sr} Hz, ${s.frames}-frame buffers, load ${s.load.toFixed(1)} %, voices ${s.voices}`; }, 500);
