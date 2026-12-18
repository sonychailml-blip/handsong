// Checks the WebAssembly scene path in node: a factory scene builds and sounds; a broken one is refused in words.
// Usage: node web/scene-check.mjs [path to hs_wasm.wasm]
import { readFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const { instance } = await WebAssembly.instantiate(readFileSync(process.argv[2] || here + '../target/wasm32-unknown-unknown/release/hs_wasm.wasm'), {});
const x = instance.exports;
const put = s => { const b = new TextEncoder().encode(s), p = x.hs_alloc(b.length); new Uint8Array(x.memory.buffer, p, b.length).set(b); return [p, b.length]; };
const err = () => new TextDecoder().decode(new Uint8Array(x.memory.buffer, x.hs_error(), x.hs_error_len()));
let fails = 0; const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };
const h = x.hs_scene(48000, 128, ...put(readFileSync(here + '../factory/scenes/scene.three-octaves.json', 'utf8')));
check(h !== 0, 'scene.three-octaves builds');
check(x.hs_sets(h) === 1, `one layer set (${x.hs_sets(h)})`);
x.hs_note_on(h, 0, 1, 0, 220, 0.8);
let peak = 0, finite = true;
for (let b = 0; b < 200; b++) { const l = new Float32Array(x.memory.buffer, x.hs_process(h, 128), 128); for (const v of l) { if (!Number.isFinite(v)) finite = false; peak = Math.max(peak, Math.abs(v)); } }
check(finite && peak > 0.01 && peak < 1, `a note sounds (peak ${peak.toFixed(3)})`);
check(x.hs_voices(h) === 3, `one key = three timbres (${x.hs_voices(h)} voices)`);
// wavetables and a split in WebAssembly: demo.tables builds, its organ through the split sounds
const t = x.hs_scene(48000, 128, ...put(readFileSync(here + '../factory/scenes/demo.tables.json', 'utf8')));
check(t !== 0 && x.hs_sets(t) === 3, `demo.tables (wavetables, a split) builds: ${t ? x.hs_sets(t) + ' sets' : err()}`);
if (t) { x.hs_note_on(t, 0, 1, 2, 293.66, 0.8); let pk = 0, fin = true;
  for (let b = 0; b < 200; b++) { const l = new Float32Array(x.memory.buffer, x.hs_process(t, 128), 128); for (const v of l) { if (!Number.isFinite(v)) fin = false; pk = Math.max(pk, Math.abs(v)); } }
  check(fin && pk > 0.01 && pk < 1, `the organ through the split sounds (peak ${pk.toFixed(3)})`); }
const bad = x.hs_scene(48000, 128, ...put('{"format":"handsong/scene","version":1,"id":"b","slots":[{"id":"s","timbre":"no.such"}]}'));
check(bad === 0 && err().includes('no timbre «no.such»'), `a broken scene is refused: «${err()}»`);
console.log(fails ? `[scene-check] NOT A PASS — ${fails} failed` : `[scene-check] PASS — ${t ? 7 : 6} checks`);
process.exit(fails ? 1 : 0);
