// The test window's page: on-screen keys, the round-trip measure, a camera check. Talks to the engine only through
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
$('ping').onclick = async () => { $('pingOut').textContent = await measure(); };
// self-test: measure, play a muted chord, read the engine's numbers, report and close
(async () => {
  if (!(await inv('selftest'))) return;
  const ping = await measure();
  [0, 4, 7].forEach((st, i) => inv('note_on', { id: 9000 + i, key: 60 + st, vel: 0.8 }));
  await new Promise(r => setTimeout(r, 1500)); const s = await inv('stats');
  [0, 1, 2].forEach(i => inv('note_off', { id: 9000 + i }));
  inv('report', { text: `[studio selftest] ${ping}; chord: ${s.voices} voices sounding (expect 9 = 3 notes × 3 timbres), engine ${s.sr} Hz, ${s.frames}-frame buffers, load ${s.load.toFixed(1)} %; WebView ${navigator.userAgent.match(/Edg\/[\d.]+/)?.[0] || '?'}` });
})();
$('cam').onclick = async () => {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } }); $('video').srcObject = s;
    let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 3000) $('video').requestVideoFrameCallback(tick); else $('camOut').textContent = `camera: ${(n / 3).toFixed(0)} frames/s`; };
    $('video').requestVideoFrameCallback(tick);
  } catch (e) { $('camOut').textContent = 'camera: ' + e.name; }
};
setInterval(async () => { const s = await inv('stats'); $('stat').textContent = `engine: ${s.sr} Hz, ${s.frames}-frame buffers, load ${s.load.toFixed(1)} %, voices ${s.voices}`; }, 500);
