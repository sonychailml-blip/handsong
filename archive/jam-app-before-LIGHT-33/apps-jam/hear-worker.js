/* JAM-10 — THE HEARING, OFF THE MAIN THREAD (a module worker; the founder: only if it never slows the hands or a note's start — the main thread
   runs both, and the hands' detection runs there too). The audio thread's tap (worklets/hear-tap-worklet.js) sends the heard samples here in
   chunks; this worker keeps the last `fft` of them and does what listen.js did on the main thread: every `stepS` of SOUND the spectrum exactly
   as the browser's analyser gives it (pure/fft.js), frameOf + hearStep (pure/hear.js); while Rhythm is on, every `beatHopS` the small spectrum →
   the onset strength → the beat (pure/beat.js), each stamped with its own sample's context time. It posts back what changed with the whole
   hearing state (the page reads it as before) and the beat's state. Nothing is stored or sent anywhere else (rule #33). */
import { HEAR, frameOf, hearNew, hearStep, hearTuned, hearReset } from './pure/hear.js';
import { BEAT, fluxOf, beatNew, beatStep, beatReset } from './pure/beat.js';
import { spectrumDb } from './pure/fft.js';

let C=null, ring=null, w=0, total=0, nextH=0, nextB=0, x=null, db=null, xb=null, dbb=null, prevB=null, beatSent='';
let own=false, lock=false, a4=440, rhythm=false, hidden=false, rect=false;
const S=hearNew(), SB=beatNew(BEAT), cost={ n:0, ms:0, max:0 };
/* the last n samples ending `back` samples before the newest, oldest first, into out */
function last(out, back=0){ const N=ring.length, n=out.length; let i=(w-back-n)%N; if(i<0) i+=N; for(let j=0;j<n;j++){ out[j]=ring[i]; if(++i===N) i=0; } return out; }
function chunk(s, t){
  if(!C) return; const N=ring.length; for(let j=0;j<s.length;j++){ ring[w]=s[j]; if(++w===N) w=0; } total+=s.length;
  /* the beat: every hop boundary inside this chunk, its window ending at that boundary */
  if(rhythm && !hidden) while(nextB<=total){ const back=total-nextB, c0=performance.now();
    spectrumDb(last(xb, back), dbb, rect); const v=fluxOf(dbb, prevB, C.sr/C.beatFft, BEAT); prevB= prevB ? (prevB.set(dbb), prevB) : Float32Array.from(dbb);
    beatStep(SB, t+(s.length-back)/C.sr, v); nextB+=C.beatHop; add(c0);
    const k=SB.period+'|'+SB.next+'|'+SB.conf; if(k!==beatSent){ beatSent=k; postMessage({ beat:{ period:SB.period, next:SB.next, conf:SB.conf } }); } }
  else nextB=total+C.beatHop;
  /* the hearing: once per step of sound, on the last fft samples */
  if(total>=nextH){ nextH+=C.hop; if(nextH<=total) nextH=total+C.hop;   // never a burst to catch up (a hidden page, a late chunk)
    if(hidden) return; const c0=performance.now();
    spectrumDb(last(x), db, rect); const fr=frameOf(db, C.sr, a4, HEAR), ev=hearStep(S, fr, C.stepS, { own, lock }, HEAR); add(c0);
    postMessage({ ev, S, level: fr.top>-200 ? fr.top : -120, cost }); }
}
const add=c0=>{ const d=performance.now()-c0; cost.n++; cost.ms+=d; if(d>cost.max) cost.max=d; };
function set(o){ if('own' in o) own=o.own; if(o.lock!=null) lock=!!o.lock; if(Number.isFinite(o.a4)) a4=o.a4; if(o.hidden!=null) hidden=!!o.hidden;
  if(o.rhythm!=null && !!o.rhythm!==rhythm){ rhythm=!!o.rhythm; beatReset(SB); prevB=null; beatSent=''; postMessage({ beat:{ period:0, next:null, conf:0 } }); }
  if(o.rect!=null) rect=!!o.rect; }
self.onmessage=e=>{ const m=e.data||{};
  if(m.init){ const I=m.init; C={ sr:I.sr, stepS:I.stepS, hop:Math.round(I.sr*I.stepS), beatFft:I.beatFft, beatHop:Math.round(I.sr*I.beatHopS) };
    ring=new Float32Array(I.fft); x=new Float64Array(I.fft); db=new Float32Array(I.fft/2); xb=new Float64Array(I.beatFft); dbb=new Float32Array(I.beatFft/2);
    w=0; total=0; nextH=C.hop; nextB=C.beatHop; hearReset(S); beatReset(SB); prevB=null; set(I);
    if(m.port) m.port.onmessage=ev=>{ const d=ev.data; if(d && d.s) chunk(d.s, d.t); };
    postMessage({ ready:true }); }
  if(m.set) set(m.set);
  if(m.tuned) hearTuned(S);
  if(m.reset){ hearReset(S); beatReset(SB); prevB=null; beatSent=''; }
  if(m.dump) postMessage({ dump:{ db:Float32Array.from(db||[]), total } });
};
