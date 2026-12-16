/* JAM-10 — THE HEARING'S TAP on the audio thread: the heard source's samples (mono: the channels' mean), handed in chunks of 1024 straight to Jam's
   hearing worker through a MessagePort the page passed in — the main thread never touches them (it runs the hands and the notes). Each chunk
   carries the context time of its first sample. The least work here: a copy per render quantum, one transfer per 1024 samples (≈ 21 ms). Its
   output is silence (it only keeps the node pulled). Nothing is kept: the worker reads the numbers and lets them go (rule #33). */
const CH=1024;
class HearTap extends AudioWorkletProcessor{
  constructor(){ super(); this.out=null; this.buf=new Float32Array(CH); this.n=0; this.t0=0;
    this.port.onmessage=e=>{ if(e.data && e.data.port) this.out=e.data.port; if(e.data && e.data.stop){ this.out=null; } }; }
  process(inputs){
    if(!this.out) return true;
    const ins=inputs[0], len= ins && ins[0] ? ins[0].length : 128, k= ins ? ins.length : 0;
    for(let i=0;i<len;i++){ if(this.n===0) this.t0=currentTime+i/sampleRate; let v=0; for(let c=0;c<k;c++) v+=ins[c][i]; this.buf[this.n++]= k ? v/k : 0;
      if(this.n===CH){ const b=this.buf; this.out.postMessage({ s:b, t:this.t0 }, [b.buffer]); this.buf=new Float32Array(CH); this.n=0; } }
    return true;
  }
}
registerProcessor('jam-hear-tap', HearTap);
