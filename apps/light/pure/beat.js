/* JAM-6 — THE BEAT (pure; runs in node): where the music's beats fall, from an onset strength sampled about a hundred times a second.
   Published methods only (rule #32): the onset strength is the log-spectral flux (the rise of each band's level, summed; Dixon 2006, Böck 2012);
   the tempo the autocorrelation of its last seconds weighted by a log-Gaussian preference around 120 BPM (Ellis 2007, «Beat tracking by dynamic
   programming»); the phase a comb over the same seconds (each candidate beat summed back over a few periods). The tracker keeps a tempo while it
   still fits (a new one must lead for `holdS`), predicts the next beat and corrects it a little at each look (`phaseGain`), and says how sure it is.
   No beat while the music is unsure — then nothing pulses and nothing snaps. */

export const BEAT=Object.freeze({
  rate:50,            // Hz: the onset envelope's grid
  winS:8,             // s of envelope looked at
  minBpm:60, maxBpm:190, preferBpm:120, preferOct:0.7,   // the tempo's range and the log-Gaussian preference (its width in octaves)
  lookS:0.25,         // s between two looks (tempo and phase)
  holdS:2,            // s a new tempo must lead before it is taken
  lead:0.08,          // the share by which a new tempo's score must beat the current one's
  phaseGain:0.35,     // how far one look moves the predicted beat toward the comb's best
  minConf:0.7,        // below this sureness: no beat (music with a beat: 0.85 and more; a noise: 0.5 and less)
  warmS:4,            // s of music before the first beat is told
  floorDb:-100,       // dB: below this a band counts as silent (its rise is not an onset)
  loHz:30, hiHz:8000, bands:24,   // the flux's log-spaced bands
});

/* one onset strength from two successive spectra (dB arrays, the same size): the rise of each of `bands` log-spaced bands (its mean level),
   summed — so a kick's few low bins weigh as much as a snare's many */
export function fluxOf(db, prev, binHz, B=BEAT){
  if(!prev) return 0; const nb=B.bands, r=Math.log(B.hiHz/B.loHz); let s=0;
  for(let j=0;j<nb;j++){ const f0=B.loHz*Math.exp(r*j/nb), f1=B.loHz*Math.exp(r*(j+1)/nb), k0=Math.max(1, Math.floor(f0/binHz)), k1=Math.min(db.length-1, Math.max(k0, Math.ceil(f1/binHz)-1));
    let a=0, b=0; for(let k=k0;k<=k1;k++){ a+=Math.max(B.floorDb, db[k]); b+=Math.max(B.floorDb, prev[k]); } const d=(a-b)/(k1-k0+1); if(d>0) s+=d; }
  return s/nb; }

export function beatNew(B=BEAT){ const n=Math.round(B.winS*B.rate);
  return { env:new Float64Array(n), head:0, filled:0, t:null, slot:null, lookAt:0, period:0, cand:0, candS:0, next:null, conf:0, heardS:0, B }; }
export const beatReset=S=>{ S.env.fill(0); S.head=0; S.filled=0; S.t=null; S.slot=null; S.lookAt=0; S.period=0; S.cand=0; S.candS=0; S.next=null; S.conf=0; S.heardS=0; };

/* the envelope, oldest first (a copy) */
function envOf(S){ const n=S.env.length, out=new Float64Array(n); for(let i=0;i<n;i++) out[i]=S.env[(S.head+i)%n]; return out; }

/* the tempo: autocorrelation of the (mean-removed, half-wave) envelope over the lags of minBpm..maxBpm, times the preference. Returns
   { period (slots, fractional), score, conf } — conf: how the best stands over the mean of the lags */
export function tempoOf(env, B=BEAT){
  const n=env.length; let m=0; for(const x of env) m+=x; m/=n; const e=env.map(x=>Math.max(0, x-m));
  const l0=Math.floor(60*B.rate/B.maxBpm), l1=Math.ceil(60*B.rate/B.minBpm), ac=new Float64Array(l1+2);
  let e0=0; for(let i=0;i<n;i++) e0+=e[i]*e[i]; if(!(e0>0)) return null;
  for(let L=l0-1;L<=l1+1;L++){ let s=0; for(let i=L;i<n;i++) s+=e[i]*e[i-L]; ac[L]=s/e0; }
  const pref=L=>{ const o=Math.log2((60*B.rate/L)/B.preferBpm)/B.preferOct; return Math.exp(-0.5*o*o); };
  let best=-1, bs=-Infinity, mean=0, cnt=0;
  for(let L=l0;L<=l1;L++){ const s=ac[L]*pref(L); mean+=s; cnt++; if(s>bs && ac[L]>=ac[L-1] && ac[L]>=ac[L+1]){ bs=s; best=L; } }
  if(best<0) return null; mean/=cnt;
  const a=ac[best-1], b=ac[best], c=ac[best+1], den=a-2*b+c, p= den<0 ? Math.max(-0.5, Math.min(0.5, 0.5*(a-c)/den)) : 0;
  return { period:best+p, score:bs, conf: bs>0 ? Math.max(0, Math.min(1, (bs-mean)/bs)) : 0, ac }; }
/* a tempo's own score in an autocorrelation (for holding the current one) */
function scoreAt(ac, L, B){ const i=Math.round(L); if(i<1 || i>=ac.length-1) return 0; const o=Math.log2((60*B.rate/L)/B.preferBpm)/B.preferOct; return Math.max(ac[i-1], ac[i], ac[i+1])*Math.exp(-0.5*o*o); }

/* the phase: for a period P (slots), the offset back from the envelope's end where the beats sum most (a comb over the window, newer weighs more) */
export function phaseOf(env, P){
  const n=env.length, steps=Math.max(1, Math.round(P)); let best=0, bs=-Infinity;
  for(let ph=0;ph<steps;ph++){ let s=0, w=1; for(let x=n-1-ph; x>=0; x-=P, w*=0.9){ const i=Math.round(x); if(i>=0) s+=w*(env[i] + 0.5*((env[i-1]||0)+(env[i+1]||0))); } if(s>bs){ bs=s; best=ph; } }
  return best; }

/* ONE SAMPLE: an onset strength v at time t (seconds, any clock that runs on). Returns { beat } true when a look moved the tracker; the
   predicted beats: S.next (time), S.period (s; 0 = none), S.conf. The caller asks beatAt / nextBeat for times. */
export function beatStep(S, t, v){
  const B=S.B, ev={ look:false };
  if(S.t==null){ S.t=t; S.slot=Math.floor(t*B.rate); }
  const slot=Math.floor(t*B.rate), n=S.env.length; let gap=slot-S.slot;
  if(gap>n) gap=n;
  for(let k=1;k<gap;k++){ S.env[S.head]=0; S.head=(S.head+1)%n; S.filled=Math.min(n, S.filled+1); }   // slots no sample reached
  if(gap>=1){ S.env[S.head]=v; S.head=(S.head+1)%n; S.filled=Math.min(n, S.filled+1); }
  else { const i=(S.head-1+n)%n; S.env[i]=Math.max(S.env[i], v); }   // two samples in one slot: the stronger
  S.heardS+= Math.max(0, t-S.t); S.t=t; S.slot=slot;
  if(t<S.lookAt) return ev; S.lookAt=t+B.lookS; ev.look=true;
  if(S.heardS<B.warmS || S.filled<n/2){ return ev; }
  const env=envOf(S), tp=tempoOf(env, B); if(!tp){ S.conf=0; return ev; }
  /* the tempo: keep the current one while it still fits; a new one must lead for holdS */
  if(!S.period){ S.period=tp.period/B.rate; }
  else { const cur=S.period*B.rate, curS=scoreAt(tp.ac, cur, B), same=Math.abs(tp.period-cur)<=1.5;
    if(same){ S.period=(0.8*cur+0.2*tp.period)/B.rate; S.cand=0; S.candS=0; }
    else if(tp.score>curS*(1+B.lead)){ if(Math.abs(tp.period-S.cand)<=1.5) S.candS+=B.lookS; else { S.cand=tp.period; S.candS=B.lookS; }
      if(S.candS>=B.holdS){ S.period=tp.period/B.rate; S.cand=0; S.candS=0; S.next=null; } }
    else { S.cand=0; S.candS=0; } }
  S.conf=tp.conf;
  /* the phase: the comb's last beat, moved a little toward from the prediction */
  const P=S.period*B.rate, ph=phaseOf(env, P), slotEnd=S.slot+1, lastBeat=(slotEnd-1-ph)/B.rate;
  let next=lastBeat; while(next<=t) next+=S.period;
  if(S.next==null) S.next=next;
  else { let pred=S.next; while(pred<=t) pred+=S.period;   // the prediction carried on
    let d=next-pred; if(d>S.period/2) d-=S.period; if(d<-S.period/2) d+=S.period; S.next=pred+B.phaseGain*d; }
  return ev; }

/* the beat at or after time t (null: no beat now) */
export function nextBeat(S, t){ if(!S.period || S.next==null || S.conf<S.B.minConf) return null; let b=S.next; while(b<t) b+=S.period; while(b-S.period>=t) b-=S.period; return b; }
export const beatBpm=S=> S.period && S.conf>=S.B.minConf ? 60/S.period : 0;
