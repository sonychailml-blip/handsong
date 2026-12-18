// The test page: loads the module and a factory scene (one key = three timbres in three octaves), sends notes.
const $ = id => document.getElementById(id);
const notes = [0, 2, 4, 5, 7, 9, 11, 12], keys = 'asdfghjk';
let node, sets = [];
$('start').onclick = async () => {
  const ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
  await ctx.audioWorklet.addModule('worklet.js');
  node = new AudioWorkletNode(ctx, 'hs-engine', { outputChannelCount: [2] }); node.connect(ctx.destination);
  const wasm = await (await fetch('../target/wasm32-unknown-unknown/release/hs_wasm.wasm')).arrayBuffer();
  node.port.onmessage = ({ data }) => { if (data.ready) { sets = [0]; $('stat').textContent = `ready · ${data.sets} layer set(s)`; }
    if (data.error) $('stat').textContent = `scene: ${data.error}`;
    if (data.load !== undefined) $('stat').textContent = `load ${(data.load * 100).toFixed(1)} % · voices ${data.voices}`; };
  node.port.postMessage({ wasm, scene: await (await fetch('../factory/scenes/scene.three-octaves.json')).text() });
  $('start').disabled = true;
};
const on = k => { if (!node || !sets.length) return; const hz = 261.63 * 2 ** (notes[k] / 12); sets.forEach((s, i) => node.port.postMessage({ on: 1, id: k * 10 + i, set: s, hz, vel: 0.8 })); };
const off = k => { if (node) sets.forEach((s, i) => node.port.postMessage({ off: 1, id: k * 10 + i })); };
notes.forEach((_, k) => { const b = document.createElement('button'); b.textContent = keys[k].toUpperCase();
  b.onpointerdown = () => on(k); b.onpointerup = b.onpointerleave = () => off(k); $('keys').append(b); });
const down = new Set();
addEventListener('keydown', e => { const k = keys.indexOf(e.key); if (k >= 0 && !down.has(k)) { down.add(k); on(k); } });
addEventListener('keyup', e => { const k = keys.indexOf(e.key); if (k >= 0) { down.delete(k); off(k); } });
