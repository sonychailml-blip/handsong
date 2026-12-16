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
  /* JAM-4: the chord memory turns faster when the harmony CHANGES (a new chord: the frame unlike the memory two frames running) — sooner, and a
     melody note alone (a small change) never triggers it */
  chordFastTau:0.12, chordNovelty:0.3, chordNovFrames:2,
  /* JAM-4: THE BASS. Trusted only when it is there (its share of the sound) and STEADY (one note holds most of its short memory: a walking bass or
     a passing note spreads it); then the bass on a chord's root favours that chord, a bass on another chord note is an inversion (C/E is still
     C — a small favour), a bass outside the chord counts against it */
  bassRoot:0.06, bassInv:0.04, bassOut:0.04, bassSteadyLo:0.4, bassSteadyHi:0.8, bassPresent:0.15,
  // the harmony's own chroma leans on the middle register, where chords are played (a tune sits higher)
  harmHiHz:700, harmTopHz:1400, harmMid:0.55, harmTop:0.3,
  lowShare:0.25, lowTau:1.2,   // lowTau: the bass line's memory (a walking line spreads over it; a held bass fills it)   // the bass LINE: the lowest note under bassHi at least this share of the strongest one there (not an overtone)
  sameSetMargin:0.08, sameSetTrust:0.3,   // one set of notes, two names (C6 = Am7, Dm6 = Bm7♭5, a dim7): a steady bass names the root
  tuneTau:10, tuneMinC:12, tuneHoldS:5, tuneMaxC:45,   // cents: a steady offset beyond 12 for 5 s moves A4 (never more than 45 at once)
  maxPeaks:80,               // the strongest peaks of a frame that count
  ownWeight:0.3,             // while Jam's own notes sound (a microphone hears them) the music counts this much
  /* JAM-2: Jam's own notes KNOWN (their pitch classes): those notes and their strongest overtones (the fifth, the major third) are taken out of the
     frame before it counts — the music in the other notes is still heard in full */
  ownCut:0.05, ownCut5:0.4, ownCut3:0.7, ownKnownWeight:0.7,
  /* JAM-2: THE MODE — which notes the song uses (its set) and which is home (its tonic): any of Jam's 12-note scales */
  modeTau:20,                // s: the mode's memory (a song shows all its notes in this time)
  modeWarmS:7,               // s of sound before a first mode
  modeHoldS:3,               // s a new mode must lead
  modeMargin:0.03,           // by this much (its score)
  modeHomeMargin:0.06,       // a new home among the SAME notes (D Dorian ↔ G Mixolydian) needs more: the notes on the field stay right either way
  modeLead:0.015,
  modeKeep:0.3,              // a key change keeps this much of the mode's memory (the rest: what plays now)
  /* a MODULATION heard by the mode itself: a short memory whose best mode has other notes (2 or more) than the current one, leading it there by
     modeFastMargin for modeFastHoldS — the mode moves at once and its long memory takes the short one's (a borrowed chord changes one note at most) */
  modeFastTau:6, modeFastHoldS:5, modeFastMargin:0.08, modeFastNotes:2,            // the best must lead the runner-up by this much at all (else: not sure — the key's major / minor stands)
  modeEps:0.12,              // the share of a frame's notes a scale leaves to chance (passing notes, overtones, noise)
  tonicW:Object.freeze({ bass:0.6, chord:0.8, chroma:0.4, kk:0.3 }),   // what tells the home note: the bass, the chord most heard, the note most heard, the key profile
  /* the BLUES FORM: major / dominant chords on I and IV (and V) carrying most of the harmony, and a minor third in the tune over them — the blues
     scale is the answer there although the chords' own major thirds lie outside it (no set explains both: the form is told apart by name) */
  bluesChords:0.6, bluesThird:0.5, bluesBonus:0.02,
});

/* Krumhansl & Kessler (1982) key profiles: C major and C minor, the rating of each pitch class from C */
export const KEY_PROFILE=Object.freeze({
  major:Object.freeze([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]),
  minor:Object.freeze([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]) });
/* chord shapes (intervals from the root). APPEND only: a chord's type is its position (the probes and the rows name them by it).
   JAM-4: + sixths, added ninths, ninths, half-diminished, diminished seventh, augmented, seventh-suspended, suspended second. */
export const CHORDS=Object.freeze([
  ['', [0,4,7]], ['m', [0,3,7]], ['7', [0,4,7,10]], ['m7', [0,3,7,10]], ['maj7', [0,4,7,11]], ['dim', [0,3,6]], ['sus4', [0,5,7]],
  ['6', [0,4,7,9]], ['m6', [0,3,7,9]], ['add9', [0,4,7,2]], ['m(add9)', [0,3,7,2]], ['9', [0,4,7,10,2]], ['m9', [0,3,7,10,2]], ['maj9', [0,4,7,11,2]],
  ['m7♭5', [0,3,6,10]], ['dim7', [0,3,6,9]], ['aug', [0,4,8]], ['7sus4', [0,5,7,10]], ['sus2', [0,2,7]]
].map(([s,iv])=>Object.freeze({ suffix:s, iv:Object.freeze(iv), w:Object.freeze(iv.map((x,j)=> j===0 || j===1 ? 1 : j===2 ? 0.85 : 0.75)),
  /* a cost by how rare the shape is (a triad wins a tie; a sixth or a ninth must be clearly there, not a tune passing over the chord) */
  cost:({ '':0, m:0, '7':0.02, m7:0.02, maj7:0.025, dim:0.02, sus4:0.03, '6':0.06, m6:0.06, add9:0.06, 'm(add9)':0.06, '9':0.07, m9:0.07, maj9:0.08,
    'm7♭5':0.035, dim7:0.045, aug:0.04, '7sus4':0.05, sus2:0.05 })[s] })));
const MAJOR_SET=[0,2,4,5,7,9,11], MINOR_SET=[0,2,3,5,7,8,10,11];
/* JAM-2: the modes Jam can hear — Jam's own 12-note scales by their permanent ids (core/data/modes), their steps from the tonic and a small prior
   (the common ones win a near tie). The tonic triad's third (major / minor) is read off the steps. Locrian, whole-tone and chromatic are left out:
   no song sits in them long enough to be heard as such. */
export const MODES=Object.freeze([
  ['major',[0,2,4,5,7,9,11],0.05], ['natural-minor',[0,2,3,5,7,8,10],0.05], ['dorian',[0,2,3,5,7,9,10],0.02], ['mixolydian',[0,2,4,5,7,9,10],0.02],
  ['phrygian',[0,1,3,5,7,8,10],0], ['lydian',[0,2,4,6,7,9,11],0], ['harmonic-minor',[0,2,3,5,7,8,11],0.01], ['melodic-minor',[0,2,3,5,7,9,11],0],
  ['harmonic-major',[0,2,4,5,7,8,11],0], ['melodic-major',[0,2,4,5,7,8,10],0], ['phrygian-dominant',[0,1,4,5,7,8,10],0], ['hungarian-minor',[0,2,3,6,7,8,11],0],
  ['double-harmonic',[0,1,4,5,7,8,11],0], ['blues',[0,3,5,6,7,10],0], ['major-penta',[0,2,4,7,9],0.01], ['minor-penta',[0,3,5,7,10],0.01]
].map(([id,iv,prior])=>Object.freeze({ id, iv:Object.freeze(iv), prior, minor:!iv.includes(4) })));
const CH_MINOR=new Set(['m','m7','m6','m(add9)','m9']), CH_MAJOR=new Set(['','7','maj7','sus4','6','add9','9','maj9','7sus4','sus2']);   // the harmonic minor's raised 7th counts as in the key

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
  const chroma=new Float64Array(12), bass=new Float64Array(12), harm=new Float64Array(12); let re=0, im=0, wsum=0;
  for(let i=0;i<peaks.length;i++){ const P=peaks[i]; let w=P.w;
    for(let n=2;n<=4;n++){ const f0=P.f/n, j=at(f0*0.9856);   // an overtone of a lower, stronger peak? (within 25 cents of f/n)
      for(let q=j;q<i && fs[q]<=f0*1.0146;q++) if(peaks[q].w>=0.5*P.w){ w*=0.3; n=5; break; } }
    const m=69+12*Math.log2(P.f/a4), n=Math.round(m), dev=m-n, pc=mod12(n);
    const near=Math.max(0, 1-Math.abs(dev)/0.5); chroma[pc]+=w*near;   // a peak between two notes counts little
    harm[pc]+=w*near*(P.f<H.harmHiHz ? 1 : P.f<H.harmTopHz ? H.harmMid : H.harmTop);   // JAM-4: the harmony's register
    if(P.f<H.bassHi){ bass[pc]+=w*near; P.cw=w*near; P.pc=pc; }
    re+=P.w*Math.cos(2*Math.PI*dev); im+=P.w*Math.sin(2*Math.PI*dev); wsum+=P.w; }
  /* JAM-4: the lowest clear note (a bass line is the lowest voice; chords played above it stay out) */
  let lw=0; for(const P of peaks) if(P.f<H.bassHi && P.cw>lw) lw=P.cw;
  let low=-1; if(lw>0) for(const P of peaks) if(P.f<H.bassHi && P.cw>=H.lowShare*lw){ low=P.pc; break; }
  return { chroma, bass, harm, low, top, tune:{ re, im, w:wsum }, peaks:peaks.length };
}

/* the tracker's state (a plain object the caller keeps); key/chord null = not heard yet */
export function hearNew(){ return { K:new Float64Array(12), Kf:new Float64Array(12), C:new Float64Array(12), B:new Float64Array(12), heardS:0, quietS:0,
  key:null, cand:null, candS:0, chord:null, chCand:null, chCandS:0, chGoneS:0, tre:0, tim:0, tuneC:0, tuneCand:0, tuneS:0, conf:0, scores:null,
  M:new Float64Array(12), MB:new Float64Array(12), Hmaj:new Float64Array(12), Hmin:new Float64Array(12), modeS:0, mode:null, mCand:null, mCandS:0, modeTop:null,
  F:{ M:new Float64Array(12), MB:new Float64Array(12), Hmaj:new Float64Array(12), Hmin:new Float64Array(12) }, fCand:null, fCandS:0 }; }

const norm=v=>{ let s=0; for(const x of v) s+=x; return s>0 ? v.map(x=>x/s) : v.slice(); };
function corr(a, b){ let ma=0, mb=0; for(let i=0;i<12;i++){ ma+=a[i]; mb+=b[i]; } ma/=12; mb/=12;
  let s=0, sa=0, sb=0; for(let i=0;i<12;i++){ const x=a[i]-ma, y=b[i]-mb; s+=x*y; sa+=x*x; sb+=y*y; } return sa>0 && sb>0 ? s/Math.sqrt(sa*sb) : 0; }
/* the 24 keys' correlations with a profile vector (index tonic + 12·minor) */
export function keyScores(v, P=KEY_PROFILE){ const out=new Float64Array(24);
  for(let t=0;t<12;t++) for(const mi of [0,1]){ const prof=mi ? P.minor : P.major, rot=new Float64Array(12); for(let i=0;i<12;i++) rot[mod12(t+i)]=prof[i]; out[t+12*mi]=corr(v, rot); }
  return out; }
const keyAt=i=>({ tonic:i%12, minor:i>=12 }), idxOf=k=>k.tonic+(k.minor?12:0);
/* how much the bass is to be trusted now (0…1): there (its share of the sound) and steady (one note holds its short memory); and which note */
export function bassTrust(B, share, H=HEAR){ const bn=norm(B); let bp=-1, top=0; for(let i=0;i<12;i++) if(bn[i]>top){ top=bn[i]; bp=i; }
  const steady=Math.max(0, Math.min(1, (top-H.bassSteadyLo)/(H.bassSteadyHi-H.bassSteadyLo))), there=Math.max(0, Math.min(1, share/H.bassPresent));
  return { pc:bp, trust:steady*there }; }
/* the best chord of a short profile: template likeness (the root and third weigh most), the bass when trusted (JAM-4), a cost per added note,
   a nudge toward the key's own chords. bass: { pc, trust } (bassTrust) or, as before JAM-4, a bass profile vector */
export function chordOf(c, bass, key, H=HEAR){ const cn=norm(c), kp=key ? new Set(keyPcs(key)) : null; let best=null;
  const bt= bass && bass.pc!=null ? bass : bassTrust(bass||new Float64Array(12), 1, H);
  let cc=0; for(const x of cn) cc+=x*x; if(!(cc>0)) return null;
  const score=(root, t)=>{ const { iv, w }=CHORDS[t]; let dot=0, tt=0;
      for(let j=0;j<iv.length;j++){ dot+=w[j]*cn[mod12(root+iv[j])]; tt+=w[j]*w[j]; }
      let s=dot/Math.sqrt(tt*cc) - CHORDS[t].cost;
      if(bt.trust>0 && bt.pc>=0){ const r=mod12(bt.pc-root); s+= bt.trust*(r===0 ? H.bassRoot : iv.includes(r) ? H.bassInv : -H.bassOut); }
      if(kp && iv.every(i=>kp.has(mod12(root+i)))) s+=0.03;
      return s; };
  for(let root=0;root<12;root++) for(let t=0;t<CHORDS.length;t++){ const s=score(root, t); if(!best || s>best.score) best={ root, type:t, score:s }; }
  if(best && bt.trust>=H.sameSetTrust && bt.pc>=0 && bt.pc!==best.root){ const m=chordMask(best.root, best.type);   // the same notes named from the bass
    for(let t=0;t<CHORDS.length;t++) if(chordMask(bt.pc, t)===m){ const s=score(bt.pc, t); if(s>=best.score-H.sameSetMargin){ best={ root:bt.pc, type:t, score:s }; break; } } }
  return best; }
const chordMask=(root, t)=>{ let m=0; for(const i of CHORDS[t].iv) m|=1<<mod12(root+i); return m; };

/* ONE STEP: a frame (frameOf) heard over dt seconds. o.own: Jam's own notes are sounding (the microphone hears them too); o.lock: the key is held.
   Returns what changed: { key, chord, tune, mode } (true when that one moved this step). o.own may also be the pitch classes Jam sounds now (JAM-2). */
export function hearStep(S, fr, dt, o={}, H=HEAR){
  const ev={ key:false, chord:false, tune:false, mode:false };
  const loud=fr && fr.top>H.silentDb && fr.peaks>0;
  if(!loud){ S.quietS+=dt; S.chGoneS+=dt; if(S.chord && S.chGoneS>=H.chordGoneS){ S.chord=null; S.chCand=null; ev.chord=true; } return ev; }
  S.quietS=0; S.heardS+=dt;
  const ownP= Array.isArray(o.own) ? o.own : null, w= ownP ? (ownP.length ? H.ownKnownWeight : 1) : o.own ? H.ownWeight : 1;
  let cr=fr.chroma, br=fr.bass, hr=fr.harm||fr.chroma;
  if(ownP && ownP.length){ cr=Float64Array.from(cr); br=Float64Array.from(br); hr=Float64Array.from(hr);   // Jam's own notes out of the frame (a microphone hears them)
    for(const p of ownP){ const q=mod12(p); for(const v of [cr,br,hr]){ v[q]*=H.ownCut; v[mod12(q+7)]*=H.ownCut5; v[mod12(q+4)]*=H.ownCut3; } } }
  const cn=norm(cr), bn=norm(br), hn=norm(hr);
  /* JAM-4: a harmony change (the frame unlike the chord memory, two frames running) turns the chord memory faster */
  { let d=0, a=0, b=0; const m=norm(S.C); for(let i=0;i<12;i++){ d+=hn[i]*m[i]; a+=hn[i]*hn[i]; b+=m[i]*m[i]; }
    const nov= a>0 && b>0 ? 1-d/Math.sqrt(a*b) : 1; S.nov= nov>=H.chordNovelty ? (S.nov||0)+1 : 0; }
  const ctau= S.nov>=H.chordNovFrames ? H.chordFastTau : H.chordTau;
  const ak=1-Math.exp(-dt*w/H.keyTau), af=1-Math.exp(-dt*w/H.keyFastTau), ac=1-Math.exp(-dt/ctau), ab=1-Math.exp(-dt/H.bassTau);
  for(let i=0;i<12;i++){ S.K[i]+= (cn[i]-S.K[i])*ak; S.Kf[i]+= (cn[i]-S.Kf[i])*af; S.C[i]+= (hn[i]-S.C[i])*ac; S.B[i]+= (bn[i]-S.B[i])*ab; }
  { let sb=0, sc=0; for(let i=0;i<12;i++){ sb+=br[i]; sc+=cr[i]; } S.Bl=(S.Bl||0)+((sc>0 ? sb/sc : 0)-(S.Bl||0))*ab; }   // the bass's share of the sound
  /* the bass LINE: how long each lowest note has held (one note steady = the chord's bass; a walking or passing note shares the memory) */
  if(!S.L) S.L=new Float64Array(12);
  { const lp= fr.low>=0 && !(ownP && ownP.some(p=>mod12(p)===fr.low)) ? fr.low : -1; const al=1-Math.exp(-dt/H.lowTau); for(let i=0;i<12;i++) S.L[i]+= ((i===lp ? 1 : 0)-S.L[i])*al; }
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
      if(S.candS>=hold){ S.key=best; S.cand=null; S.candS=0; ev.key=true;
        if(cur && !sameKey(best, relativeOf(cur)) && !modeHolds(S.mode, best)) modeRestart(S, ev, H); } }
    else { S.cand=null; S.candS=0; } }
  /* the chord */
  const ch=chordOf(S.C, bassTrust(fr.low!==undefined ? S.L : S.B, S.Bl||0, H), S.key, H);
  if(ch && ch.score>=H.chordMin){ S.chGoneS=0;
    const same=S.chord && S.chord.root===ch.root && S.chord.type===ch.type;
    if(same){ S.chord.score=ch.score; S.chCand=null; }
    else { if(S.chCand && S.chCand.root===ch.root && S.chCand.type===ch.type) S.chCandS+=dt; else { S.chCand=ch; S.chCandS=dt; }
      if(S.chCandS>=H.chordHoldS){ S.chord={ root:ch.root, type:ch.type, score:ch.score }; S.chCand=null; ev.chord=true; } } }
  else { S.chGoneS+=dt; if(S.chord && S.chGoneS>=H.chordGoneS){ S.chord=null; ev.chord=true; } }
  /* the mode */
  modeStep(S, cn, bn, dt, w, ev, H);
  /* the tuning: the mean offset (a circular mean, cents in −50…50) of every peak, remembered for tuneTau */
  if(fr.tune.w>0){ const at=1-Math.exp(-dt/H.tuneTau), n=fr.tune.w; S.tre+=(fr.tune.re/n-S.tre)*at; S.tim+=(fr.tune.im/n-S.tim)*at;
    const mag=Math.hypot(S.tre, S.tim), c=100*Math.atan2(S.tim, S.tre)/(2*Math.PI);
    if(mag>0.5 && Math.abs(c)>=H.tuneMinC && S.heardS>=H.tuneTau){ if(Math.sign(c)===Math.sign(S.tuneCand)) S.tuneS+=dt; else { S.tuneCand=c; S.tuneS=dt; }
      S.tuneCand=c; if(S.tuneS>=H.tuneHoldS){ S.tuneC=Math.max(-H.tuneMaxC, Math.min(H.tuneMaxC, c)); S.tuneS=0; ev.tune=true; } }
    else { S.tuneS=0; S.tuneCand=0; } }
  return ev;
}
/* JAM-2 — THE MODE. Two questions, answered apart: WHICH NOTES the song uses (a scale's set: how well it explains the long chroma — a likelihood:
   the set's notes share 1−ε of the music, the others ε, so a smaller set wins only when the music really leaves the other notes out), and WHICH IS
   HOME among them (the bass most heard, the chord most heard with the tonic triad's third, the note most heard, the key profile). The best
   (mode, tonic) of Jam's scales × 12 keys is taken when it leads for modeHoldS; a modulation (a new key, not its relative) starts it over. */
function setFit(m, iv, t, eps){ let lp=0; const inn=(1-eps)/iv.length, out=eps/(12-iv.length), mask=new Array(12).fill(false);
  for(const i of iv) mask[mod12(t+i)]=true; for(let i=0;i<12;i++) lp+= m[i]*Math.log(mask[i] ? inn : out); return lp; }
/* every (mode, tonic) scored on the remembered sound: [{ id, tonic, score, fit }] best first (the probe rows and the sheet read it) */
export function modeScores(S, H=HEAR, mem=S){
  const m=norm(mem.M), b=norm(mem.MB), hs=[...mem.Hmaj, ...mem.Hmin].reduce((a,x)=>a+x,0), kk=keyScores(mem.M), W=H.tonicW, out=[];
  const fits=new Map();   // one likelihood per distinct note set (the rotations of a scale share it)
  for(const md of MODES) for(let t=0;t<12;t++){ const key=md.iv.map(i=>mod12(t+i)).sort((x,y)=>x-y).join(',');
    let fit=fits.get(key); if(fit==null){ fit=setFit(m, md.iv, t, H.modeEps); fits.set(key, fit); }
    const h= hs>0 ? (md.minor ? mem.Hmin : mem.Hmaj)[t]/hs : 0;
    const home=W.bass*b[t] + W.chord*h + W.chroma*m[t] + W.kk*kk[t+(md.minor?12:0)];
    out.push({ id:md.id, tonic:t, score:fit+home+md.prior, fit }); }
  if(hs>0) for(let t=0;t<12;t++){ const I=mem.Hmaj[t], IV=mem.Hmaj[mod12(t+5)], V=mem.Hmaj[mod12(t+7)];
    if(I>0 && IV>0 && (I+IV+V)/hs>=H.bluesChords && m[mod12(t+3)]>=H.bluesThird/12){
      const bl=out.find(x=>x.id==='blues' && x.tonic===t), top=Math.max(...out.filter(x=>x.tonic===t).map(x=>x.score)); bl.score=Math.max(bl.score, top+H.bluesBonus); } }
  return out.sort((x,y)=>y.score-x.score); }
const sameMode=(a,b)=> !!a && !!b && a.id===b.id && a.tonic===b.tonic;
/* a new key that the heard mode already explains (its tonic triad inside the mode's notes; the blues: the same home) is no modulation: the mode stays */
function modeHolds(md, k){ if(!md) return false; if(md.id==='blues' && md.tonic===k.tonic) return true; const P=new Set(modePcs(md));
  return [0, k.minor ? 3 : 4, 7].every(i=>P.has(mod12(k.tonic+i))); }
/* a new key the mode does not explain: the mode's memory leans to what plays now (the key's short memory) — the old mode stays until a new one
   leads (a false key change, a neighbour key a few bars long, then leaves it standing) */
function modeRestart(S, ev, H=HEAR){ const k=H.modeKeep;
  for(let i=0;i<12;i++){ S.M[i]=k*S.M[i]+(1-k)*S.Kf[i]; S.MB[i]=k*S.MB[i]+(1-k)*S.B[i]; S.Hmaj[i]*=k; S.Hmin[i]*=k; }
  S.modeS=Math.min(S.modeS, H.modeWarmS-H.modeHoldS); S.mCand=null; S.mCandS=0; }
function remember(mem, cn, bn, chord, tau, dt, w){ const am=1-Math.exp(-dt*w/tau), ah=1-Math.exp(-dt/tau);
  for(let i=0;i<12;i++){ mem.M[i]+=(cn[i]-mem.M[i])*am; mem.MB[i]+=(bn[i]-mem.MB[i])*am; mem.Hmaj[i]*=1-ah; mem.Hmin[i]*=1-ah; }
  if(chord){ const sfx=CHORDS[chord.type].suffix; if(CH_MAJOR.has(sfx)) mem.Hmaj[chord.root]+=ah; else if(CH_MINOR.has(sfx)) mem.Hmin[chord.root]+=ah; } }
const setKey=md=>modePcs(md).sort((x,y)=>x-y).join(',');
const notesApart=(a,b)=>{ const A=new Set(modePcs(a)); return modePcs(b).filter(p=>!A.has(p)).length; };
function modeStep(S, cn, bn, dt, w, ev, H){
  remember(S, cn, bn, S.chord, H.modeTau, dt, w); remember(S.F, cn, bn, S.chord, H.modeFastTau, dt, w);
  S.modeS+=dt;
  if(S.modeS<H.modeWarmS) return;
  /* a modulation, heard on the short memory: its best SET must hold (its home wanders on a few seconds of music — the most voted one is taken) */
  if(S.mode){ const fs=modeScores(S, H, S.F), fb=fs[0], fc=fs.find(x=>sameMode(x, S.mode)), set=setKey(fb);
    if(notesApart(S.mode, fb)>=H.modeFastNotes && fb.score-fc.score>=H.modeFastMargin){
      if(!S.fCand || S.fCand.set!==set){ S.fCand={ set, votes:{} }; S.fCandS=0; }
      S.fCandS+=dt; const v=fb.id+'@'+fb.tonic; S.fCand.votes[v]=(S.fCand.votes[v]||0)+1;
      if(S.fCandS>=H.modeFastHoldS){ const [id, t]=Object.entries(S.fCand.votes).sort((a,b)=>b[1]-a[1])[0][0].split('@');
        S.mode={ id, tonic:+t }; for(const k of ['M','MB','Hmaj','Hmin']) S[k]=Float64Array.from(S.F[k]);
        S.fCand=null; S.fCandS=0; S.mCand=null; S.mCandS=0; S.modeS=0; ev.mode=true; return; } }   // the long memory gathers again before it may move the home
    else { S.fCand=null; S.fCandS=0; } }
  const sc=modeScores(S, H), best=sc[0], second=sc[1], cur= S.mode ? sc.find(x=>sameMode(x, S.mode)) : null;
  S.modeTop=sc.slice(0,3).map(x=>({ id:x.id, tonic:x.tonic, score:+x.score.toFixed(3) }));
  const need= cur && setKey(best)===setKey(S.mode) ? H.modeHomeMargin : H.modeMargin;
  if(sameMode(best, S.mode) || best.score-second.score<H.modeLead || (cur && best.score-cur.score<need)){ S.mCand=null; S.mCandS=0; return; }
  if(sameMode(S.mCand, best)) S.mCandS+=dt; else { S.mCand={ id:best.id, tonic:best.tonic }; S.mCandS=dt; }
  if(S.mCandS>=H.modeHoldS){ S.mode={ id:best.id, tonic:best.tonic }; S.mCand=null; S.mCandS=0; ev.mode=true; }
}
/* the notes of a mode (pitch classes) */
export const modePcs=md=>{ const M=md && MODES.find(x=>x.id===md.id); return M ? M.iv.map(i=>mod12(md.tonic+i)) : []; };

/* after A4 moved by the found offset, the offset itself starts again from zero (the next frames are measured against the new A4) */
export function hearTuned(S){ S.tre=Math.hypot(S.tre, S.tim); S.tim=0; S.tuneC=0; S.tuneS=0; S.tuneCand=0; }
/* a hard start over (a new source, the person's own key chosen by hand) */
export function hearReset(S){ Object.assign(S, hearNew()); }
