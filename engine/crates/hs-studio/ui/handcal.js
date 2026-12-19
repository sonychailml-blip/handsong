// The playing hand's depth set-up (ENGINE-24), Light's LIGHT-4 «as in Night»: the hand held at the nearest point it reaches
// while playing, the whole hand in the frame, for two seconds; depth then counts from that point. The laws and the routine
// are copied word for word from Handsong's own core/pure/handcal.js (CORE-1 / CORE-6, our code); the record and its store
// are Studio's (`calKey`, numbers only, per camera — rule #33: the camera's name is hashed, never kept). Pure: no window.
/* All times in ms of the frame's clock: nothing counts frames (the Poco tracks at about 7 fps). */
const CAL=Object.freeze({
  farRatio:0.42, tauS:0.205, band:0.009, bandK:3, bandMax:0.02, marginMax:0.03, sensMin:0.5, sensMax:2, depthMin:0.7,   // depth from 0.7x: the far end stays within arm's reach (user)
  waitMs:10000, holdLimitMs:12000, holdMs:2000, holdMaxMs:4000, minSamples:8, checkFrom:5, stillSize:0.06, stillWrist:0.05, blinkMs:800, minNear:0.25, lockJump:0.3,
  frameLm:null,   // null = all 21 landmarks must be in the frame
  sizeMin:0.06, rFarMax:0.8,   // CORE-6 farHold: the far end never below sizeMin (estimated tracking floor, ~1.9 m on a 640×480 webcam); a hold keeps at least 1/rFarMax of travel
});
const REASONS=Object.freeze(['no-hand','not-still','out-of-frame','too-far','hand-lost','low-rate','busy','synthetic','camera-changed','cancelled']);
const clamp01=v=>Math.max(0,Math.min(1,v));

/* ---- laws ---- */
/* the far end as a share of the near size: the slider divides the real travel (1/r is distance over the near distance) */
const calFarRatio=(s=1,base=CAL.farRatio)=>1/(1+(1/base-1)/s);
/* CORE-6 farHold: a far near point raises the 1x far ratio so the far end stays at sizeMin; 0.42 from near 0.143 up (every near before CORE-6 was ≥ 0.25) */
const calFarBase=near=>Math.max(CAL.farRatio,CAL.sizeMin/near);
/* the hold band follows the noise measured in this camera's hold: 3 sigmas, within a floor and a cap. The filter passes more noise at 7 fps; rates per width: docs/core/CORE-1-DESIGN.md §2.3 */
const calBand=noise=>Math.max(CAL.band,Math.min(CAL.bandMax,CAL.bandK*noise));
/* past the band, or a hand held at its near point would read just above 0 while the filter settles */
const calEndPull=noise=>Math.max(1.25*calBand(noise),Math.min(CAL.marginMax,4*noise));
/* r = size / near size; never below the hold band's reach, so the near end stays exactly 0 */
function calDepth(r,noise,s=1,base=CAL.farRatio){ const r0=1-calEndPull(noise); return clamp01((r0-r)/(r0-calFarRatio(s,base))); }
/* the time-based one-pole on the size; `st` lives on the hand, outside its pinch-reset smoothing */
function calFilter(st,hs,t){ if(st.hs==null) st.hs=hs; else st.hs+=(1-Math.exp(-Math.max(0,t-st.t)/1000/CAL.tauS))*(hs-st.hs); st.t=t; return st.hs; }
/* backlash on the unclamped ratio, ahead of the law, so both ends stay reachable */
function calHold(st,r,band=CAL.band){ if(st.r==null) st.r=r; else if(r>st.r+band) st.r=r-band; else if(r<st.r-band) st.r=r+band; return st.r; }

/* ---- robust numbers ---- */
const medianOf=a=>{ const s=[...a].sort((x,y)=>x-y), m=s.length>>1; return s.length%2 ? s[m] : (s[m-1]+s[m])/2; };
const robustSigma=a=>{ const m=medianOf(a); return 1.4826*medianOf(a.map(x=>Math.abs(x-m))); };
/* median and sigma of the samples within 3 robust sigmas */
function robust(a){ const m=medianOf(a), s=robustSigma(a), kept=a.filter(x=>Math.abs(x-m)<=3*s); const med=medianOf(kept); return { median:med, sigma:robustSigma(kept), kept:kept.length }; }

/* ---- the routine: frame({ t, hands:[landmarks], labels? }) in, phases out ---- */
const sizeOf=lm=>Math.hypot(lm[0].x-lm[9].x, lm[0].y-lm[9].y);
const calSize=sizeOf;
const inFrame=(lm,idx)=>(idx ? idx.map(i=>lm[i]) : lm).every(p=>p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1);
/* 2.56 robust sigmas spans the middle 80% of a normal spread; a single spike can't move it */
const spreadOf=a=>2.56*robustSigma(a);
/* farHold (CORE-6, opt-in): a still hand is refused only below the size that keeps a trackable travel (sizeMin/rFarMax), not at minNear */
function createCalRun({ t:t0, hand=null, C=CAL, farHold=false }){
  const nearMin= farHold ? C.sizeMin/C.rFarMax : C.minNear;
  let phase='waitHand', reason=null, advice=null, startT=t0, holdT=null, lock=null, seenT=null, win=[], runT=null, cause=null, result=null, cur=null;
  const end=(p,why)=>{ phase=p; reason=why; advice=null; };
  const active=()=>phase==='waitHand'||phase==='holdNear';
  const clear=()=>{ win=[]; runT=null; };
  /* the lock is by wrist, since the left/right label can flip between frames */
  function pick(hands,labels){
    if(lock){ let best=null, bd=C.lockJump; for(const lm of hands){ const d=Math.hypot(lm[0].x-lock.x, lm[0].y-lock.y); if(d<=bd){ bd=d; best=lm; } } return best; }
    if(hand && labels){ const i=labels.indexOf(hand); return i>=0 ? hands[i] : null; }
    let best=null, bs=-1; for(const lm of hands){ const s=sizeOf(lm); if(s>bs){ bs=s; best=lm; } } return best;
  }
  const stillAt=w=>spreadOf(w.map(s=>s.size))/medianOf(w.map(s=>s.size))<=C.stillSize && Math.hypot(spreadOf(w.map(s=>s.x)),spreadOf(w.map(s=>s.y)))<=C.stillWrist;
  /* the newest samples spanning holdMs and holding minSamples, or null while the window is short */
  function windowAt(t){ if(win.length<C.minSamples || t-win[0].t<C.holdMs) return null;
    let i=win.length-C.minSamples; while(i>0 && t-win[i].t<C.holdMs) i--; return win.slice(i); }
  function holdFrame(t,lm){
    if(!lm){ if(seenT!=null && t-seenT>C.blinkMs){ clear(); lock=null; cur=null; cause='hand-lost'; } return; }
    const size=sizeOf(lm), x=lm[0].x, y=lm[0].y;
    if(seenT!=null && t-seenT>C.blinkMs){ clear(); cause='hand-lost'; }
    seenT=t; lock={ x, y }; cur={ x, y, size }; advice=null;
    if(!inFrame(lm,C.frameLm)){ clear(); advice='back'; cause='out-of-frame'; return; }
    if(runT==null) runT=t;
    win.push({ t, size, x, y }); while(t-win[0].t>C.holdMaxMs) win.shift();
    if(win.length>=C.checkFrom && !stillAt(win.slice(-Math.max(C.minSamples,win.filter(s=>t-s.t<=C.holdMs).length)))){ win=[win[win.length-1]]; runT=t; advice='still'; cause='not-still'; return; }
    const w=windowAt(t);
    if(w){ const R=robust(w.map(s=>s.size));
      if(R.kept>=C.minSamples){
        if(R.median<nearMin){ advice='closer'; cause='too-far'; return; }
        result={ near:R.median, noise:R.sigma/R.median }; end('review',null); return; } }
    if(t-runT>=C.holdMaxMs) end('failed','low-rate');
  }
  function frame({ t, hands=[], labels=null }){
    if(!active()) return state(t);
    if(hands.some(lm=>lm.synthetic)){ end('failed','synthetic'); return state(t); }
    const lm=pick(hands,labels);
    if(phase==='waitHand'){
      if(lm){ phase='holdNear'; holdT=t; }
      else if(t-startT>=C.waitMs) end('failed','no-hand');
    }
    if(phase==='holdNear'){ holdFrame(t,lm);
      if(phase==='holdNear' && t-holdT>=C.holdLimitMs) end('failed', cause || (win.length ? 'not-still' : 'hand-lost')); }
    return state(t);
  }
  function state(t){ const span=win.length ? win[win.length-1].t-win[0].t : 0;
    return { phase, reason, advice, progress: phase==='review'||phase==='saved' ? 1 : phase==='holdNear' ? Math.min(1,span/C.holdMs) : 0, elapsed:(t??startT)-startT,
      hand:cur?{ x:cur.x, y:cur.y }:null, size:cur?cur.size:null, result }; }
  return { frame, state,
    accept(){ if(phase!=='review') return null; phase='saved'; return result; },
    cancel(){ if(active()||phase==='review'){ result=null; end('cancelled','cancelled'); } },
    fail(code){ if(!REASONS.includes(code)) throw new Error('handcal: unknown reason '+code); if(active()||phase==='review'){ result=null; end('failed',code); } } };
}


/* Studio: the hashed camera key (FNV-1a 32 over the camera's label), and the depth the engine reads: 1 = near, 0 = far
   (the tracker's z); `travel` −1 … 1 (Light's slider: + = a longer travel). Uncalibrated: the plain law with its range × 2^travel
   (travel 0 = the tracker's own (size − 0.08) / 0.19); calibrated: one filter step on the hand's own state `st`, the hold band,
   then the law, its slider s = max(depthMin, 2^−travel) as Light's setLightCalTravel. */
const fnv1a=s=>{ let h=0x811c9dc5; for(const ch of String(s)){ h^=ch.codePointAt(0); h=Math.imul(h,0x01000193)>>>0; } return h>>>0; };
const calKey=label=>fnv1a(label||'camera').toString(16).padStart(8,'0');
const NEAR=0.27, RANGE=0.19;
function zOf(lm,st,t,{ travel=0, cal=null }={}){
  const size=sizeOf(lm);
  if(!cal) return travel===0 ? clamp01((size-0.08)/RANGE) : 1-clamp01((NEAR-size)/(RANGE*Math.pow(2,travel)));
  if(st.near!==cal.near || (st.t!=null && t-st.t>CAL.blinkMs)){ for(const k of Object.keys(st)) delete st[k]; st.near=cal.near; }
  const r=calHold(st, calFilter(st, size, t)/cal.near, calBand(cal.noise));
  return 1-calDepth(r, cal.noise, Math.max(CAL.depthMin, Math.pow(2,-travel)), calFarBase(cal.near));
}
const calOk=c=>!!c && typeof c.near==='number' && c.near>0 && c.near<=2 && typeof c.noise==='number' && c.noise>=0 && c.noise<=1;

export { CAL, createCalRun, calDepth, calFilter, calHold, calBand, calFarBase, sizeOf, calKey, zOf, calOk };
