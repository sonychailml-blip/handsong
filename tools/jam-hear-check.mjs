/* JAM-1 — THE HEARING'S CHECK (dev tool; nothing here ships). Runs apps/jam/pure/hear.js in node on music whose key is known:
     node tools/jam-hear-check.mjs            synthetic music (exact, deterministic): keys, a modulation, chords, noise, a detuned recording; with CONTROLS
     node tools/jam-hear-check.mjs --clips    also our own published clips (tools/.out/videos/published/<song>/…-land.mp4, decoded by ffmpeg),
                                              each against the key its song is set in (apps/light/songs.js) — a real-world reading, reported
   The synthetic part is also the data runner's row «JAM hearing» (tools/probe-data.mjs imports jamHearRows). Ends with a verdict line. */
import { HEAR, frameOf, hearNew, hearStep, hearTuned, keyScores, CHORDS } from '../apps/jam/pure/hear.js';
import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SR=48000, FFT=16384, N=FFT/2, DT=0.1, NAMES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const keyName=k=> k ? NAMES[k.tonic]+(k.minor?' minor':' major') : '—', chordName=c=> c ? NAMES[c.root]+CHORDS[c.type].suffix : '—';

/* a deterministic noise (no Math.random: the row must give the same answer every run) */
function rng(seed){ let s=seed>>>0||1; return ()=>{ s^=s<<13; s>>>=0; s^=s>>17; s^=s<<5; s>>>=0; return s/4294967296; }; }
/* a synthetic analyser frame: each note a harmonic series (amplitude 0.55^(h−1)), each partial a narrow peak (the window's main lobe), over a noise floor */
function synthFrame(notes, a4, R, noiseDb=-100){ const lin=new Float64Array(N);
  for(let k=0;k<N;k++) lin[k]=Math.pow(10, (noiseDb+6*R())/20);
  for(const [m,amp] of notes) for(let h=1;h<=6;h++){ const f=a4*Math.pow(2,(m-69)/12)*h, kc=f/(SR/FFT); if(kc>=N-3) break; const A=amp*Math.pow(0.55,h-1)*0.05;
    for(let k=Math.floor(kc)-3;k<=Math.ceil(kc)+3;k++){ if(k<1||k>=N) continue; const d=k-kc; lin[k]+=A*Math.exp(-d*d/1.8); } }
  const db=new Float32Array(N); for(let k=0;k<N;k++) db[k]=20*Math.log10(lin[k]); return db; }
/* chords as notes: a bass (an octave or two down), the chord in the middle, a melody note of the key on top */
const triad=(root, minor, oct=4)=>[root, root+(minor?3:4), root+7].map(x=>12*(oct+1)+x);
function play(prog, secs, a4=440, seed=7, melodyOf=null){ const R=rng(seed), out=[];
  for(const [root,minor,extra] of prog){ const n=Math.round(secs/DT);
    for(let i=0;i<n;i++){ const notes=[[12*3+root, 1.0], ...triad(root,minor).map(m=>[m,0.7])]; if(extra) notes.push([12*5+root+extra, 0.5]);
      if(melodyOf){ const m=melodyOf(i); if(m!=null) notes.push([m, 0.8]); } out.push(synthFrame(notes, a4, R)); } }
  return out; }
function run(frames, o={}, H=HEAR){ const S=hearNew(), log=[]; let t=0, a4=440;   // as the app: a found tuning moves A4, and the offset starts again
  for(const db of frames){ const fr=frameOf(db, SR, a4, H); const ev=hearStep(S, fr, DT, o, H); t+=DT;
    if(ev.key) log.push({ t:+t.toFixed(1), key:keyName(S.key) }); if(ev.tune){ log.push({ t:+t.toFixed(1), tune:Math.round(S.tuneC) }); a4*=Math.pow(2, S.tuneC/1200); hearTuned(S); } }
  return { S, log }; }
const C_MAJ=[[0,false],[5,false],[7,false,10],[0,false]], A_MIN=[[9,true],[2,true],[4,false],[9,true]], Eb_MAJ=[[3,false],[8,false],[10,false,10],[3,false]];

export function jamHearRows(){
  const rows=[], row=(name, ok, msg)=>rows.push({ name, ok, msg });
  /* 1 — C major (I IV V7 I, twice): C major, and the chords heard in turn */
  { const { S, log }=run(play([...C_MAJ,...C_MAJ], 2));
    row('a C major progression', S.key && S.key.tonic===0 && !S.key.minor && log.filter(x=>x.key).length===1, `key ${keyName(S.key)}, changes ${JSON.stringify(log)}`); }
  /* 2 — A minor (i iv V i, the V with its G♯): A minor */
  { const { S }=run(play([...A_MIN,...A_MIN], 2));
    row('an A minor progression', S.key && S.key.tonic===9 && S.key.minor, `key ${keyName(S.key)}`); }
  /* 3 — a modulation: 16 s in C major, then 16 s in E♭ major — one switch, within 10 s of the change (the long memory must turn: about 9 s) */
  { const { S, log }=run([...play([...C_MAJ,...C_MAJ],2), ...play([...Eb_MAJ,...Eb_MAJ],2,440,9)]); const sw=log.filter(x=>x.key);
    row('a modulation C → E♭', sw.length===2 && sw[0].key==='C major' && sw[1].key==='E♭ major' && sw[1].t>16 && sw[1].t<=26, `changes ${JSON.stringify(sw)}`); }
  /* 4 — chords, step by step: the chord heard at the end of each 2 s chord is that chord */
  { const S=hearNew(), want=[[0,0],[5,0],[7,2],[0,0],[9,1],[2,1],[4,0],[9,1]], got=[]; const R=rng(3);
    for(const [root,type] of want){ const iv=CHORDS[type].iv; for(let i=0;i<20;i++){ const notes=[[36+root,1], ...iv.map(x=>[60+root+x,0.7])]; hearStep(S, frameOf(synthFrame(notes,440,R),SR,440), DT); }
      got.push(S.chord ? [S.chord.root, S.chord.type] : null); }
    row('chords in turn', got.every((g,i)=>g && g[0]===want[i][0] && g[1]===want[i][1]), `heard ${got.map(g=>g?NAMES[g[0]]+CHORDS[g[1]].suffix:'—').join(' ')}`); }
  /* 5 — noise and silence: no key, no chord */
  { const R=rng(5), fr=[]; for(let i=0;i<200;i++) fr.push(synthFrame([], 440, R, -60+10*R())); const { S }=run(fr);
    row('noise gives no key', !S.key && !S.chord, `key ${keyName(S.key)}, chord ${chordName(S.chord)}`); }
  /* 6 — a recording tuned 30 cents sharp (A = 447.7): the key is still C major, and the tuning reads +30 ± 5 */
  { const a4=440*Math.pow(2,30/1200); const { S, log }=run(play([...C_MAJ,...C_MAJ,...C_MAJ],2,a4)); const tn=log.filter(x=>x.tune!=null);
    row('a recording 30 cents sharp', S.key && S.key.tonic===0 && !S.key.minor && tn.length===1 && Math.abs(tn[0].tune-30)<=5, `key ${keyName(S.key)}, tuning ${JSON.stringify(tn)}`); }
  /* 7 — Jam's own notes (a microphone hears them): while they sound the music counts less, so a modulation is followed later, never sooner */
  { const fr=[...play([...C_MAJ,...C_MAJ],2), ...play([...Eb_MAJ,...Eb_MAJ],2,440,9)], own=i=>i>=160;
    const go=o=>{ const S=hearNew(); let t=0, at=null; fr.forEach((db,i)=>{ const ev=hearStep(S, frameOf(db,SR,440), DT, o(i)); t+=DT; if(ev.key && t>16 && at==null) at=+t.toFixed(1); }); return at; };
    const ta=go(()=>({})), tb=go(i=>({ own:own(i) }));
    row('own notes slow the key down', ta!=null && (tb==null || tb>ta+1), `E♭ found at ${ta} s; with own notes sounding, at ${tb} s`); }
  /* 8 — borrowed chords do not move the key: C major with a ♭VII (B♭) and a iv (Fm), two seconds each */
  { const { S, log }=run(play([[0,false],[5,false],[10,false],[0,false],[5,true],[0,false],[7,false,10],[0,false],[0,false],[5,false]],2));
    row('borrowed chords keep the key', S.key && S.key.tonic===0 && !S.key.minor && log.filter(x=>x.key).length===1, `key ${keyName(S.key)}, changes ${JSON.stringify(log)}`); }
  /* CONTROLS — the checks above can fail: (a) a shuffled key profile misses C major; (b) no hold (switch at once) flips more than once in the
     modulation; (c) the overtone discount off: the chord row's shapes still found (not a control) — instead a major third shifted to a minor one is heard as minor */
  { const SH={ major:[2.23,6.35,3.48,2.33,4.38,2.52,4.09,5.19,2.39,2.88,3.66,2.29], minor:KEY_SHUF };
    const sc=keyScores(run(play([...C_MAJ,...C_MAJ],2)).S.K, SH); let bi=0; for(let i=1;i<24;i++) if(sc[i]>sc[bi]) bi=i;
    const H0={ ...HEAR, holdS:0.1, margin:0, relMargin:0 }, sw=run([...play([...C_MAJ,...C_MAJ],2), ...play([...Eb_MAJ,...Eb_MAJ],2,440,9)], {}, H0).log.filter(x=>x.key).length;
    const S=hearNew(), R=rng(11); for(let i=0;i<20;i++) hearStep(S, frameOf(synthFrame([[36,1],[60,0.7],[63,0.7],[67,0.7]],440,R),SR,440), DT);
    const okA= !(bi===0), okB= sw>2, okC= S.chord && S.chord.type===1;
    row('CONTROLS', okA && okB && okC, `shuffled profile best ${keyName({ tonic:bi%12, minor:bi>=12 })} (C major would be wrong); no hold: ${sw} switches (>2 wanted); C–E♭–G heard as ${chordName(S.chord)} (Cm wanted)`); }
  return rows;
}
const KEY_SHUF=[3.53,6.33,2.68,2.60,3.52,5.38,2.54,3.98,4.75,3.17,2.69,3.34];

/* our own clips: decode, analyse as the browser would (Blackman window, |X|/N in dB), follow the key */
function blackman(n){ const w=new Float64Array(n); for(let i=0;i<n;i++) w[i]=0.42-0.5*Math.cos(2*Math.PI*i/(n-1))+0.08*Math.cos(4*Math.PI*i/(n-1)); return w; }
function fftMag(x){ const n=x.length, re=Float64Array.from(x), im=new Float64Array(n);
  for(let i=1,j=0;i<n;i++){ let b=n>>1; for(;j&b;b>>=1) j^=b; j^=b; if(i<j){ [re[i],re[j]]=[re[j],re[i]]; } }
  for(let len=2;len<=n;len<<=1){ const a=-2*Math.PI/len, wr=Math.cos(a), wi=Math.sin(a);
    for(let i=0;i<n;i+=len){ let cr=1, ci=0; for(let j=0;j<len/2;j++){ const ur=re[i+j], ui=im[i+j], vr=re[i+j+len/2]*cr-im[i+j+len/2]*ci, vi=re[i+j+len/2]*ci+im[i+j+len/2]*cr;
      re[i+j]=ur+vr; im[i+j]=ui+vi; re[i+j+len/2]=ur-vr; im[i+j+len/2]=ui-vi; const t=cr*wr-ci*wi; ci=cr*wi+ci*wr; cr=t; } } }
  const db=new Float32Array(n/2); for(let k=0;k<n/2;k++) db[k]=20*Math.log10(Math.hypot(re[k],im[k])/n+1e-12); return db; }
async function clips(){ const { SONGS }=await import('../apps/light/songs.js'), dir=path.join(ROOT,'tools/.out/videos/published'), W=blackman(FFT), out=[];
  if(!existsSync(dir)) return [{ name:'clips', ok:true, msg:'no clips folder here — skipped' }];
  const truth={ elise:{ tonic:9, minor:true }, deck:{ tonic:5, minor:false }, canon:{ tonic:2, minor:false } };
  for(const id of readdirSync(dir)){ const s=SONGS[id], set=s && (s.setup||s); let want=truth[id] || (set && /major|minor|penta/.test(set.scale) ? { tonic:set.key, minor:/minor/.test(set.scale) } : null);
    if(!want) continue; const f=readdirSync(path.join(dir,id)).find(x=>/-land\.mp4$/.test(x)); if(!f) continue;
    const r=spawnSync('ffmpeg',['-v','error','-i',path.join(dir,id,f),'-ac','1','-ar',String(SR),'-f','f32le','-'],{ maxBuffer:1<<30 }); if(r.status) continue;
    const pcm=new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length>>2), S=hearNew(), hop=Math.round(DT*SR), seen=[];
    for(let i=0;i+FFT<=pcm.length;i+=hop){ const x=new Float64Array(FFT); for(let j=0;j<FFT;j++) x[j]=pcm[i+j]*W[j]; const ev=hearStep(S, frameOf(fftMag(x),SR,440), DT); if(ev.key) seen.push(`${(i/SR).toFixed(0)}s ${keyName(S.key)}`); }
    const same=S.key && (S.key.tonic===want.tonic && S.key.minor===want.minor), rel=S.key && !same && ((S.key.minor ? (S.key.tonic+3)%12 : (S.key.tonic+9)%12)===want.tonic) && S.key.minor!==want.minor;
    out.push({ name:id, ok:same||rel, exact:same, msg:`${keyName(want)} wanted → ${keyName(S.key)}${rel?' (its relative: the same notes)':''} · ${seen.join(', ')}` }); }
  return out; }

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const rows=jamHearRows(); for(const r of rows) console.log(`  ${r.ok?'✓':'✗'} ${r.name}: ${r.msg}`);
  let bad=rows.filter(r=>!r.ok).length;
  if(process.argv.includes('--clips')){ const c=await clips(); for(const r of c) console.log(`  ${r.ok?(r.exact?'✓':'≈'):'✗'} clip ${r.name}: ${r.msg}`);
    console.log(`[jam-hear] clips: ${c.filter(r=>r.exact).length} exact, ${c.filter(r=>r.ok&&!r.exact).length} relative, ${c.filter(r=>!r.ok).length} wrong of ${c.length} (a reading, not part of the verdict)`); }
  console.log(bad ? `[jam-hear] NOT A PASS — ${bad} of ${rows.length} rows` : `[jam-hear] PASS — ${rows.length} rows (synthetic, exact), controls caught`); process.exit(bad?1:0);
}
