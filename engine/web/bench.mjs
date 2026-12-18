// The engine compiled to WebAssembly (SIMD128), timed in node's V8 — the same JavaScript engine as Chrome's AudioWorklet.
// The PLAN §10 scene, exactly as the native bench builds it. Usage: node web/bench.mjs [path to hs_wasm.wasm]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const wasmPath = process.argv[2] || here + '../target/wasm32-unknown-unknown/release/hs_wasm.wasm';
const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), {});
const x = instance.exports, SR = 48000, N = 128;
const put = s => { const b = new TextEncoder().encode(s), p = x.hs_alloc(b.length); new Uint8Array(x.memory.buffer, p, b.length).set(b); return [p, b.length]; };
const h = x.hs_new(SR, N);
const slot = x.hs_add_timbre(h, ...put(readFileSync(here + '../factory/bench/plan10.json', 'utf8')), 0);
if (slot < 0) throw new Error('timbre refused');
for (const k of ['reverb', 'reverb', 'delay', 'delay', 'delay', 'delay', 'compressor']) if (x.hs_slot_fx(h, slot, ...put(k)) < 0) throw new Error(k);
const set = x.hs_add_set1(h, slot, 1.0, 0.03, 0.0);
for (let i = 0; i < 32; i++) x.hs_note_on(h, 0, i, set, 65 * (1 + i * 0.21), 0.8);
x.hs_process(h, N);
const secs = 4, blocks = Math.floor(secs * SR / N); let best = Infinity;
for (let k = 0; k < 3; k++) { const t = performance.now(); for (let b = 0; b < blocks; b++) x.hs_process(h, N); best = Math.min(best, (performance.now() - t) / 1000); }
const l = new Float32Array(x.memory.buffer, x.hs_process(h, N), N);
if (!l.every(Number.isFinite) || !l.some(v => v !== 0)) throw new Error('no sound or not finite');
console.log(`WASM (SIMD128) PLAN §10 scene: ${(best / secs * 100).toFixed(1)} % of one core, voices ${x.hs_voices(h)}`);
