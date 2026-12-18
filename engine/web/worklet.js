// AudioWorklet host of the engine's WebAssembly module: setup once from the page's message, then 128 frames a call.
class HsEngine extends AudioWorkletProcessor {
  constructor() {
    super(); this.x = null; this.h = 0; this.load = 0; this.n = 0;
    this.port.onmessage = async ({ data }) => {
      if (data.wasm) {
        const { instance } = await WebAssembly.instantiate(data.wasm, {}); const x = this.x = instance.exports;
        const put = s => { const b = new TextEncoder().encode(s), p = x.hs_alloc(b.length); new Uint8Array(x.memory.buffer, p, b.length).set(b); return [p, b.length]; };
        this.h = x.hs_new(sampleRate, 128);
        this.sets = data.timbres.map(([json, fx, ratio, gain, pan]) => {
          const slot = x.hs_add_timbre(this.h, ...put(json), 0); for (const k of fx) x.hs_slot_fx(this.h, slot, ...put(k));
          return x.hs_add_set1(this.h, slot, ratio, gain, pan);
        });
        this.port.postMessage({ ready: true, sets: this.sets });
      } else if (this.x && data.on) this.x.hs_note_on(this.h, 0, data.id, data.set, data.hz, data.vel);
      else if (this.x && data.off) this.x.hs_note_off(this.h, 0, data.id);
    };
  }
  process(_, outputs) {
    const o = outputs[0]; if (!this.x || !o[0]) return true;
    const t = Date.now(), x = this.x, n = o[0].length;
    const l = new Float32Array(x.memory.buffer, x.hs_process(this.h, n), n), r = new Float32Array(x.memory.buffer, x.hs_right(this.h), n);
    o[0].set(l); if (o[1]) o[1].set(r);
    this.load += Date.now() - t; if (++this.n === 375) { this.port.postMessage({ load: this.load / (375 * n / sampleRate * 1000), voices: x.hs_voices(this.h) }); this.load = 0; this.n = 0; }
    return true;
  }
}
registerProcessor('hs-engine', HsEngine);
