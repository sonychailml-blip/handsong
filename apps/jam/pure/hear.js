/* JAM-1 — HEARING THE MUSIC (pure: no DOM, no Web Audio, no state of its own; runs in node — data row «JAM hearing»). Jam listens to the music
   around it (a microphone or a browser tab) and keeps its note field in that music's key, so whatever the hands touch fits.
   Two layers, by design (the founder asked: the whole key, or every chord?) — both:
     - the KEY, slow and steady: a pitch-class profile with a memory of about ten seconds, matched against the 24 major and minor keys; a new key
       must lead clearly for a few seconds before the field moves (so a passing chord never moves it, and a real modulation does, a few seconds late);
     - the CHORD, fast: a half-second memory matched against chord shapes; the field only SHOWS its notes (they glow), it never moves with them —
       a field that jumped with every chord could not be played.
   Plus the TUNING: a recording tuned away from A = 440 (an old record, 432, a detuned piano) is heard as a steady offset and A4 follows it.
   Methods from the published literature, written here from the papers' descriptions: the chromagram (Fujishima 1999), key finding by profile
   correlation (Krumhansl & Kessler 1982; Krumhansl 1990), chord templates (Fujishima 1999). The profile numbers are the published experimental values. */

export const HEAR=Object.freeze({
  fLo:62, fHi:2100,          // Hz: the chroma's range (B1 … C7); higher partials only blur the picture
  bassHi:250,                // Hz: below this a peak also counts toward the bass (the chord's root)
  floorOct:1/6,              // the local floor of the spectrum: its mean over ± a sixth of an octave
  peakDb:7,                  // a peak stands at least this far over its floor
  silentDb:-72,              // a frame whose loudest peak is below this is silence (dBFS of the analyser)
  keyTau:8,                  // s: the key's long memory (steady through a borrowed chord)
  keyFastTau:3,              // s: its short memory (what plays now); a new key must win in BOTH — a mix of the old and new key (C major + E♭ major
                             //    reads as C minor) wins only the long one, a borrowed chord only the short one
  chordTau:0.45,             // s: the chord's memory
  bassTau:0.6,               // s: the bass's memory
  warmS:2.5,                 // s of sound before a first key
  firstHoldS:1.0,            // s a first key must lead
  holdS:1.5,                 // s a new key must lead the current one (in both memories: the agreement is most of the proof)
  nearHoldS:4,               // s for a NEIGHBOUR key (one note apart, C → F or G): what a borrowed chord or a passing dominant suggests
  margin:0.05,               // by this much (correlation)
  relMargin:0.12,            // a switch to the relative major / minor (the same notes) needs more
  minCorr:0.5,               // the best key's correlation must reach this to be taken
  chordMin:0.72, chordHoldS:0.2, chordGoneS:1.2,
  tuneTau:10, tuneMinC:12, tuneHoldS:5, tuneMaxC:45,   // cents: a steady offset beyond 12 for 5 s moves A4 (never more than 45 at once)
  maxPeaks:80,               // the strongest peaks of a frame that count
  ownWeight:0.3,             // while Jam's own notes sound (a microphone hears them) the music counts this much
});

/* Krumhansl & Kessler (1982) key profiles: C major and C minor, the rating of each pitch class from C */
export const KEY_PROFILE=Object.freeze({
  major:Object.freeze([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]),
  minor:Object.freeze([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]) });
/* chord shapes (intervals from the root), their weights (a seventh counts less) and a small cost for the four-note ones (a triad wins a tie) */
export const CHORDS=Object.freeze([
  ['', [0,4,7]], ['m', [0,3,7]], ['7', [0,4,7,10]], ['m7', [0,3,7,10]], ['maj7', [0,4,7,11]], ['dim', [0,3,6]], ['sus4', [0,5,7]] ].map(([s,iv])=>Object.freeze({ suffix:s, iv:Object.freeze(iv) })));
const MAJOR_SET=[0,2,4,5,7,9,11], MINOR_SET=[0,2,3,5,7,8,10,11];   // the harmonic minor's raised 7th counts as in the key

const mod12=n=>((n%12)+12)%12;
/* the notes of a key (pitch classes) — a minor key: natural minor + the leading tone */
export const keyPcs=k=> k ? (k.minor ? MINOR_SET : MAJOR_SET).map(i=>mod12(k.tonic+i)) : [];
export const chordPcs=c=> c ? CHORDS[c.type].iv.map(i=>mod12(c.root+i)) : [];
export const sameKey=(a,b)=> !!a && !!b && a.tonic===b.tonic && a.minor===b.minor;
/* the relative major / minor: the same seven notes (C major ↔ A minor) */
/* how many notes of b are not in a (C major → F major 1, → E♭ major 3) */
export const keyDistance=(a,b)=>{ const A=new Set(keyPcs(a)); return keyPcs(b).filter(p=>!A.has(p)).length; };
export const relativeOf=k=> k.minor ? { tonic:mod12(k.tonic+3), minor:false } : { tonic:mod12(k.tonic-3), minor:true };

/* ONE ANALYSER FRAME → what it holds. db: the analyser's spectrum in dB (Float32Array, fftSize/2 bins), sr the sample rate, a4 the reference.
   Peaks over the local floor (parabolic centre), each to its nearest equal-tempered pitch class; a peak that sits at 2×, 3× or 4× a stronger lower
   peak is mostly that note's overtone and counts little. Returns chroma and bass (12 each, raw weights), the loudest peak (dB), the tuning vector. */
export function frameOf(db, sr, a4=440, H=HEAR){
  const N=db.length, binHz=sr/(2*N), lin=new Float64Array(N), pre=new Float64Array(N+1);
  for(let k=0;k<N;k++){ const v=db[k]; lin[k]= v>-200 && Number.isFinite(v) ? Math.pow(10, v/20) : 0; pre[k+1]=pre[k]+lin[k]; }
  const r=Math.pow(2, H.floorOct), k0=Math.max(2, Math.floor(H.fLo/binHz)), k1=Math.min(N-2, Math.ceil(H.fHi/binHz));
  const peaks=[]; let top=-Infinity;
  for(let k=k0;k<=k1;k++){ const b=db[k]; if(!(b>db[k-1] && b>=db[k+1])) continue;
    const lo=Math.max(0, Math.min(k-2, Math.floor(k/r))), hi=Math.min(N-1, Math.max(k+2, Math.ceil(k*r))), mean=(pre[hi+1]-pre[lo])/(hi-lo+1);
    const floorDb= mean>0 ? 20*Math.log10(mean) : -200; if(b-floorDb<H.peakDb) continue;
    const a=db[k-1], c=db[k+1], den=a-2*b+c, p= den<0 ? Math.max(-0.5, Math.min(0.5, 0.5*(a-c)/den)) : 0;
    peaks.push({ f:(k+p)*binHz, w:Math.sqrt(Math.max(0, lin[k]-mean)), db:b }); if(b>top) top=b; }
  /* the strongest peaks only (music has a few dozen; a noisy room thousands — the cost stays flat), back in frequency order */
  if(peaks.length>H.maxPeaks){ peaks.sort((x,y)=>y.w-x.w); peaks.length=H.maxPeaks; peaks.sort((x,y)=>x.f-y.f); }
  const fs=peaks.map(x=>x.f), at=f=>{ let lo=0, hi=fs.length-1; while(lo<hi){ const m=(lo+hi)>>1; if(fs[m]<f) lo=m+1; else hi=m; } return lo; };
  const chroma=new Float64Array(12), bass=new Float64Array(12); let re=0, im=0, wsum=0;
  for(let i=0;i<peaks.length;i++){ const P=peaks[i]; let w=P.w;
    for(let n=2;n<=4;n++){ const f0=P.f/n, j=at(f0*0.9856);   // an overtone of a lower, stronger peak? (within 25 cents of f/n)
      for(let q=j;q<i && fs[q]<=f0*1.0146;q++) if(peaks[q].w>=0.5*P.w){ w*=0.3; n=5; break; } }
    const m=69+12*Math.log2(P.f/a4), n=Math.round(m), dev=m-n, pc=mod12(n);
    const near=Math.max(0, 1-Math.abs(dev)/0.5); chroma[pc]+=w*near;   // a peak between two notes counts little
    if(P.f<H.bassHi) bass[pc]+=w*near;
    re+=P.w*Math.cos(2*Math.PI*dev); im+=P.w*Math.sin(2*Math.PI*dev); wsum+=P.w; }
  return { chroma, bass, top, tune:{ re, im, w:wsum }, peaks:peaks.length };
}

/* the tracker's state (a plain object the caller keeps); key/chord null = not heard yet */
export function hearNew(){ return { K:new Float64Array(12), Kf:new Float64Array(12), C:new Float64Array(12), B:new Float64Array(12), heardS:0, quietS:0,
  key:null, cand:null, candS:0, chord:null, chCand:null, chCandS:0, chGoneS:0, tre:0, tim:0, tuneC:0, tuneCand:0, tuneS:0, conf:0, scores:null }; }

const norm=v=>{ let s=0; for(const x of v) s+=x; return s>0 ? v.map(x=>x/s) : v.slice(); };
function corr(a, b){ let ma=0, mb=0; for(let i=0;i<12;i++){ ma+=a[i]; mb+=b[i]; } ma/=12; mb/=12;
  let s=0, sa=0, sb=0; for(let i=0;i<12;i++){ const x=a[i]-ma, y=b[i]-mb; s+=x*y; sa+=x*x; sb+=y*y; } return sa>0 && sb>0 ? s/Math.sqrt(sa*sb) : 0; }
/* the 24 keys' correlations with a profile vector (index tonic + 12·minor) */
export function keyScores(v, P=KEY_PROFILE){ const out=new Float64Array(24);
  for(let t=0;t<12;t++) for(const mi of [0,1]){ const prof=mi ? P.minor : P.major, rot=new Float64Array(12); for(let i=0;i<12;i++) rot[mod12(t+i)]=prof[i]; out[t+12*mi]=corr(v, rot); }
  return out; }
const keyAt=i=>({ tonic:i%12, minor:i>=12 }), idxOf=k=>k.tonic+(k.minor?12:0);
/* the best chord of a short profile (and the bass), with a nudge toward the key's own chords */
export function chordOf(c, bass, key){ const cn=norm(c), bn=norm(bass), kp=key ? new Set(keyPcs(key)) : null; let best=null;
  let cc=0; for(const x of cn) cc+=x*x; if(!(cc>0)) return null;
  for(let root=0;root<12;root++) for(let t=0;t<CHORDS.length;t++){ const iv=CHORDS[t].iv; let dot=0, tt=0;
      for(let j=0;j<iv.length;j++){ const w= j===3 ? 0.7 : 1; dot+=w*cn[mod12(root+iv[j])]; tt+=w*w; }
      let s=dot/Math.sqrt(tt*cc) + 0.12*bn[root] - (iv.length>3 ? 0.03 : 0);
      if(kp && iv.every(i=>kp.has(mod12(root+i)))) s+=0.03;
      if(!best || s>best.score) best={ root, type:t, score:s }; }
  return best; }

/* ONE STEP: a frame (frameOf) heard over dt seconds. o.own: Jam's own notes are sounding (the microphone hears them too); o.lock: the key is held.
   Returns what changed: { key, chord, tune } (true when that one moved this step). */
export function hearStep(S, fr, dt, o={}, H=HEAR){
  const ev={ key:false, chord:false, tune:false };
  const loud=fr && fr.top>H.silentDb && fr.peaks>0;
  if(!loud){ S.quietS+=dt; S.chGoneS+=dt; if(S.chord && S.chGoneS>=H.chordGoneS){ S.chord=null; S.chCand=null; ev.chord=true; } return ev; }
  S.quietS=0; S.heardS+=dt;
  const w=o.own ? H.ownWeight : 1, cn=norm(fr.chroma), bn=norm(fr.bass);
  const ak=1-Math.exp(-dt*w/H.keyTau), af=1-Math.exp(-dt*w/H.keyFastTau), ac=1-Math.exp(-dt/H.chordTau), ab=1-Math.exp(-dt/H.bassTau);
  for(let i=0;i<12;i++){ S.K[i]+= (cn[i]-S.K[i])*ak; S.Kf[i]+= (cn[i]-S.Kf[i])*af; S.C[i]+= (cn[i]-S.C[i])*ac; S.B[i]+= (bn[i]-S.B[i])*ab; }
  /* the key */
  const sc=keyScores(S.K); S.scores=sc; let bi=0; for(let i=1;i<24;i++) if(sc[i]>sc[bi]) bi=i;
  const best=keyAt(bi), bs=sc[bi], scf=keyScores(S.Kf); let fi=0; for(let i=1;i<24;i++) if(scf[i]>scf[fi]) fi=i;
  const agree= fi===bi;   // the short memory names the same key
  let second=-1; for(let i=0;i<24;i++){ if(i===bi) continue; const k=keyAt(i); if(sameKey(k, relativeOf(best))) continue; if(sc[i]>second) second=sc[i]; }
  S.conf=Math.max(0, Math.min(1, (bs-second)/0.25)) * Math.max(0, Math.min(1, (bs-0.3)/0.5));
  if(!o.lock && S.heardS>=H.warmS && bs>=H.minCorr){
    const cur=S.key, curS= cur ? sc[idxOf(cur)] : -1, rel= cur && sameKey(best, relativeOf(cur));
    const lead= !cur ? Infinity : bs-curS, need= rel ? H.relMargin : H.margin, near= cur && keyDistance(cur, best)<=1, hold= !cur ? H.firstHoldS : near ? H.nearHoldS : H.holdS;
    if(!sameKey(best, cur) && lead>=need && (agree || !cur)){
      if(sameKey(S.cand, best)) S.candS+=dt; else { S.cand=best; S.candS=dt; }
      if(S.candS>=hold){ S.key=best; S.cand=null; S.candS=0; ev.key=true; } }
    else { S.cand=null; S.candS=0; } }
  /* the chord */
  const ch=chordOf(S.C, S.B, S.key);
  if(ch && ch.score>=H.chordMin){ S.chGoneS=0;
    const same=S.chord && S.chord.root===ch.root && S.chord.type===ch.type;
    if(same){ S.chord.score=ch.score; S.chCand=null; }
    else { if(S.chCand && S.chCand.root===ch.root && S.chCand.type===ch.type) S.chCandS+=dt; else { S.chCand=ch; S.chCandS=dt; }
      if(S.chCandS>=H.chordHoldS){ S.chord={ root:ch.root, type:ch.type, score:ch.score }; S.chCand=null; ev.chord=true; } } }
  else { S.chGoneS+=dt; if(S.chord && S.chGoneS>=H.chordGoneS){ S.chord=null; ev.chord=true; } }
  /* the tuning: the mean offset (a circular mean, cents in −50…50) of every peak, remembered for tuneTau */
  if(fr.tune.w>0){ const at=1-Math.exp(-dt/H.tuneTau), n=fr.tune.w; S.tre+=(fr.tune.re/n-S.tre)*at; S.tim+=(fr.tune.im/n-S.tim)*at;
    const mag=Math.hypot(S.tre, S.tim), c=100*Math.atan2(S.tim, S.tre)/(2*Math.PI);
    if(mag>0.5 && Math.abs(c)>=H.tuneMinC && S.heardS>=H.tuneTau){ if(Math.sign(c)===Math.sign(S.tuneCand)) S.tuneS+=dt; else { S.tuneCand=c; S.tuneS=dt; }
      S.tuneCand=c; if(S.tuneS>=H.tuneHoldS){ S.tuneC=Math.max(-H.tuneMaxC, Math.min(H.tuneMaxC, c)); S.tuneS=0; ev.tune=true; } }
    else { S.tuneS=0; S.tuneCand=0; } }
  return ev;
}
/* after A4 moved by the found offset, the offset itself starts again from zero (the next frames are measured against the new A4) */
export function hearTuned(S){ S.tre=Math.hypot(S.tre, S.tim); S.tim=0; S.tuneC=0; S.tuneS=0; S.tuneCand=0; }
/* a hard start over (a new source, the person's own key chosen by hand) */
export function hearReset(S){ Object.assign(S, hearNew()); }
