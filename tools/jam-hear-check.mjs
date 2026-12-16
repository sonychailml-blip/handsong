/* JAM-1 — THE HEARING'S CHECK (dev tool; nothing here ships). Runs apps/light/pure/hear.js in node on music whose key is known:
     node tools/jam-hear-check.mjs            synthetic music (exact, deterministic): keys, a modulation, chords, noise, a detuned recording; with CONTROLS
     node tools/jam-hear-check.mjs --clips    also our own published clips (tools/.out/videos/published/<song>/…-land.mp4, decoded by ffmpeg),
                                              each against the key its song is set in (apps/light/songs.js) — a real-world reading, reported
   The synthetic part is also the data runner's row «JAM hearing» (tools/probe-data.mjs imports jamHearRows). Ends with a verdict line. */
import { HEAR, frameOf, hearNew, hearStep, hearTuned, keyScores, CHORDS, MODES } from '../apps/light/pure/hear.js';
import { noteClass, toChord, helpTarget, dimmedPcs, HELP } from '../apps/light/pure/help.js';
import { BEAT, fluxOf, beatNew, beatStep, nextBeat, beatBpm } from '../apps/light/pure/beat.js';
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
/* JAM-2: a song in a mode — a bass on each chord's root, the chord, and a melody walking the mode's notes (a new note every 0.4 s, by step or a
   third, deterministic), so the song shows its whole set as music does. chords: [semitones from the tonic, the chord's steps] */
const MAJ=[0,4,7], MIN=[0,3,7], DIM=[0,3,6], DOM=[0,4,7,10];
function modeSong(tonic, iv, chords, rounds=3, secs=2, seed=21, a4=440){ const R=rng(seed), out=[]; let d=0;
  for(let r=0;r<rounds;r++) for(const [root, ch] of chords){ const n=Math.round(secs/DT);
    for(let i=0;i<n;i++){ if(i%4===0){ const st=[1,-1,2,-1,1,-2,1][Math.floor(R()*7)]; d=Math.max(0, Math.min(2*iv.length-1, d+st)); }
      const mel=12*5+tonic+iv[d%iv.length]+12*Math.floor(d/iv.length);
      const notes=[[12*3+tonic+root, 1.0], ...ch.map(x=>[12*4+tonic+root+x, 0.6]), [mel, 0.8]]; out.push(synthFrame(notes, a4, R)); } }
  return out; }
const modeName=m=> m ? NAMES[m.tonic]+' '+m.id : '—';
function runMode(frames, o={}, H=HEAR){ const S=hearNew(), log=[]; let t=0;
  for(const db of frames){ const ev=hearStep(S, frameOf(db, SR, 440, H), DT, o, H); t+=DT; if(ev.mode) log.push({ t:+t.toFixed(1), mode:modeName(S.mode) }); if(ev.key && o.keys) log.push({ t:+t.toFixed(1), key:keyName(S.key) }); }
  return { S, log }; }
const IV=id=>MODES.find(m=>m.id===id).iv;
/* the songs: the mode wanted, its tonic, its chords (typical of it) */
export { modeSong, runMode, IV, synthFrame, rng };
export const MODE_SONGS=[
  ['C major', 'major', 0, [[0,MAJ],[5,MAJ],[7,DOM],[0,MAJ],[9,MIN],[5,MAJ],[7,MAJ],[0,MAJ]]],
  ['A natural minor', 'natural-minor', 9, [[0,MIN],[5,MIN],[7,MIN],[0,MIN],[8,MAJ],[10,MAJ],[0,MIN],[3,MAJ]]],
  ['D Dorian', 'dorian', 2, [[0,MIN],[5,MAJ],[0,MIN],[5,MAJ],[0,MIN],[2,MIN],[0,MIN],[5,MAJ]]],
  ['G Mixolydian', 'mixolydian', 7, [[0,MAJ],[10,MAJ],[5,MAJ],[0,MAJ],[0,MAJ],[10,MAJ],[0,MAJ],[5,MAJ]]],
  ['E Phrygian', 'phrygian', 4, [[0,MIN],[1,MAJ],[0,MIN],[10,MIN],[0,MIN],[1,MAJ],[3,MAJ],[0,MIN]]],
  ['F Lydian', 'lydian', 5, [[0,MAJ],[2,MAJ],[0,MAJ],[2,MAJ],[0,MAJ],[7,MAJ],[0,MAJ],[2,MAJ]]],
  ['A harmonic minor', 'harmonic-minor', 9, [[0,MIN],[5,MIN],[7,MAJ],[0,MIN],[0,MIN],[8,MAJ],[7,MAJ],[0,MIN]]],
  ['E Phrygian dominant', 'phrygian-dominant', 4, [[0,MAJ],[1,MAJ],[0,MAJ],[5,MIN],[0,MAJ],[1,MAJ],[8,MAJ],[0,MAJ]]],
  ['A Hungarian minor', 'hungarian-minor', 9, [[0,MIN],[11,MAJ],[0,MIN],[8,MAJ],[0,MIN],[11,MAJ],[6,DIM],[0,MIN]]],
  ['C double harmonic', 'double-harmonic', 0, [[0,MAJ],[1,MAJ],[0,MAJ],[5,MIN],[0,MAJ],[1,MAJ],[11,MIN],[0,MAJ]]],
  ['A blues', 'blues', 9, [[0,DOM],[5,DOM],[0,DOM],[7,DOM],[0,DOM],[5,DOM],[0,DOM],[7,DOM]]],
  ['G major pentatonic', 'major-penta', 7, [[0,MAJ],[0,MAJ],[9,MIN],[0,MAJ],[0,MAJ],[9,MIN],[0,MAJ],[0,MAJ]]],
];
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
  /* 9 — JAM-2: the MODE of each song (its notes and its home), heard within the song (24–48 s), and never a wrong mode on the way */
  { const got=[]; let okAll=true, worst=0;
    for(const [name, id, tonic, chords] of MODE_SONGS){ const { S, log }=runMode(modeSong(tonic, IV(id), chords));
      const ok= S.mode && S.mode.id===id && S.mode.tonic===tonic && log.length===1; if(!ok) okAll=false; if(log[0]) worst=Math.max(worst, log[0].t);
      got.push(ok ? `${name} ✓ ${log[0].t}s` : `${name} ✗ → ${modeName(S.mode)} ${JSON.stringify(log)} top ${JSON.stringify(S.modeTop)}`); }
    row('the mode of 12 songs', okAll, `${got.join('; ')}; the latest first mode at ${worst} s`); }
  /* 10 — JAM-2: Jam's own notes KNOWN (a microphone hears them): a loud F♯ of Jam's own over a C major song does not make it Lydian */
  { const R=rng(31), fr=modeSong(0, IV('major'), MODE_SONGS[0][3]).map((db,i)=>db);   // the song
    const own=modeSong(0, IV('major'), MODE_SONGS[0][3]).map((_,i)=>synthFrame([[66, 1.6],[78, 1.2]], 440, R));   // Jam's own F♯ (loud)
    const mix=fr.map((db,i)=>{ const o=new Float32Array(db.length); for(let k=0;k<db.length;k++) o[k]=20*Math.log10(Math.pow(10,db[k]/20)+Math.pow(10,own[i][k]/20)); return o; });
    const a=runMode(mix, { own:[6] }).S, b=runMode(mix, {}).S;
    row('own notes known are not heard', a.mode && a.mode.id==='major' && a.mode.tonic===0 && !(b.mode && b.mode.id==='major' && b.mode.tonic===0),
      `with own F♯ known: ${modeName(a.mode)} (C major wanted); not known (the control): ${modeName(b.mode)}`); }
  /* 11 — JAM-2: a modulation moves the mode too: 24 s of C major, then 30 s of E♭ major → the mode ends E♭ major, and never names a third one */
  { const { S, log }=runMode([...modeSong(0, IV('major'), MODE_SONGS[0][3], 2), ...modeSong(3, IV('major'), MODE_SONGS[0][3], 2, 2, 23)]);
    const named=log.map(x=>x.mode).filter(x=>x!=='—'), sw=log.find(x=>x.mode==='E♭ major');   // the change at 32 s: followed within 12 s
    const ok= S.mode && S.mode.id==='major' && S.mode.tonic===3 && named.every(x=>x==='C major'||x==='E♭ major') && sw && sw.t<=44;
    row('a modulation moves the mode', ok, `modes ${JSON.stringify(log)}`); }
  /* 12 — JAM-3: the Help's rule. Over C (C E G): F, C♯, A♭ avoid; D, A, B colours. Over Am: F, B♭ avoid. Over G7: C avoid, E a colour (13th).
     Resolve: F over C touched 0.1 s sounds as played, held 0.4 s slides down to E; a chord just changed waits its grace; mute: silent; chord only:
     F → E, D → C (a tie goes down), A → G */
  { const C=[0,4,7], Am=[9,0,4], G7=[7,11,2,5], cls=(pc,ch)=>({ chord:'K', colour:'c', avoid:'a' })[noteClass(pc,ch)];
    const got={ C:[0,1,2,4,5,8,9,11].map(p=>cls(p,C)).join(''), Am:[5,10,11,2].map(p=>cls(p,Am)).join(''), G7:[0,4,8].map(p=>cls(p,G7)).join(''),
      res:[helpTarget('resolve',5,C,100,1000).d, helpTarget('resolve',5,C,400,1000).d, helpTarget('resolve',5,C,1000,100).d, helpTarget('resolve',2,C,1000,1000).d].join(','),
      mute:[helpTarget('mute',5,C,0,1000).mute, helpTarget('mute',2,C,0,1000).mute].join(','), chord:[5,2,9].map(p=>helpTarget('chord',p,C,0,0).d).join(','),
      free:helpTarget('free',5,C,1000,1000).d, dim:dimmedPcs('resolve',C).join(','), dimChord:dimmedPcs('chord',C).length };
    const want={ C:'KacKaacc', Am:'aacc', G7:'aca', res:'0,-1,0,0', mute:'true,false', chord:'-1,-2,-2', free:0, dim:'1,5,8', dimChord:9 };
    const ok=Object.keys(want).every(k=>String(got[k])===String(want[k]));
    row('the Help\'s rule (JAM-3)', ok, `got ${JSON.stringify(got)}${ok ? '' : ' wanted '+JSON.stringify(want)}`); }
  /* 13 — JAM-4: chords as music plays them — triads and sevenths, then the new shapes (6, m6, 9, add9, m7♭5, m9, maj9, dim7, aug, 7sus4, sus2), over a
     bass on the root, on the third (inversions), walking (root, third, fifth, a passing step — every 0.5 s), no bass, and a loud voice on top. Counted
     from 0.4 s into each chord: «notes» = the right set of notes (what the glow and the Help use), «exact» = the right name too */
  { const c=chordBench(), lim={ root:95, inv:75, walk:93, none:90, voice:95, extRoot:82, extWalk:82 }, exactExtRoot=75, latMax=0.5;
    const ok=Object.keys(lim).every(k=>c[k].notes>=lim[k]) && c.extRoot.exact>=exactExtRoot && c.root.lat<=latMax && c.none.lat<=latMax;
    row('chords: shapes, inversions, a walking bass (JAM-4)', ok, Object.entries(c).map(([k,v])=>`${k} ${v.notes}% (exact ${v.exact}%, ${v.lat} s)`).join('; ')
      +` — at least ${JSON.stringify(lim)}, extRoot exact ≥ ${exactExtRoot}%, root/none ≤ ${latMax} s`); }
  /* 14 — JAM-6: the beat of drum songs (kick on every beat, snare on 2 and 4, hats on the eighths; spectra at a jittered ~60 Hz as a page reads
     them): 75…140 BPM, a swing, a tempo change (110 → 124 at 15 s, judged from 25 s); each beat after 8 s predicted 0.15 s before it, within 40 ms.
     Any tempo may read as its half (170 → 85: every other beat — still on the beat). A noise gives no beat. */
  { const got=[], ok=[];
    for(const o of BEAT_SONGS){ const sng=drumSong(o), j=beatJudge(sng, beatRun(sng), o.change ? 25 : 8), want= o.bpm2 ? [o.bpm2] : o.change ? [o.change.bpm] : [o.bpm, o.bpm/2];
      const fine= j.hit>=90 && Math.abs(j.medErr)<=30 && want.some(b=>Math.abs(j.bpm-b)/b<=0.02); ok.push(fine);
      got.push(`${o.bpm}${o.swing ? ' swing' : ''}${o.change ? '→'+o.change.bpm : ''}: ${j.bpm} BPM, ${j.hit}% within 40 ms (median ${j.medErr} ms)${fine ? '' : ' ✗'}`); }
    const told=[1,2,3].map(seed=>beatRun(drumSong({ quiet:true, seed })).filter(x=>x.t>10 && x.nb!=null).length);
    row('the beat (JAM-6)', ok.every(Boolean) && told.every(n=>n===0), `${got.join('; ')}; a noise told ${told.join('/')} beats (0 wanted)`); }
  /* CONTROLS (JAM-6) — the beat row can fail: (h) no phase correction (the first phase kept) loses the swung song; (i) no new tempo ever taken
     loses the tempo change; (j) no sureness asked: a noise is told beats */
  { const sw=drumSong({ bpm:96, swing:1 }), ch=drumSong(BEAT_SONGS.at(-1)), h=beatJudge(sw, beatRun(sw, { ...BEAT, phaseGain:0 })), i=beatJudge(ch, beatRun(ch, { ...BEAT, holdS:1e9 }), 25);
    const n=beatRun(drumSong({ quiet:true, seed:1 }), { ...BEAT, minConf:0 }).filter(x=>x.t>10 && x.nb!=null).length;
    row('CONTROLS (beat)', h.hit<90 && i.hit<90 && n>0, `no phase correction: the swing ${h.hit}% (< 90 wanted); no new tempo: the change ${i.hit}% (< 90 wanted); no sureness: a noise told ${n} beats (> 0 wanted)`); }
  /* CONTROLS (JAM-4) — the chord row can fail: (f) a naive bass (every lowest note trusted at once) follows a walking line's passing notes;
     (g) no naming from the bass (C6 named Am7, Dm6 Bm7♭5) loses the exact names of the new shapes */
  { const f=chordBench({ lowTau:0.1, bassSteadyLo:0, bassSteadyHi:0.3 }, ['walk']), g=chordBench({ sameSetTrust:9 }, ['extRoot']);
    row('CONTROLS (chords)', f.walk.notes<93 && g.extRoot.exact<75, `naive bass: walking ${f.walk.notes}% (< 93 wanted); no naming from the bass: extended exact ${g.extRoot.exact}% (< 75 wanted)`); }
  /* CONTROLS (JAM-2) — the mode checks can fail: (d) no likelihood of the set (ε = 0.5: every set alike) misses D Dorian; (e) no home evidence
     (every weight 0) misses the tonic of A natural minor (the same notes as C major) */
  { const dor=MODE_SONGS[2], amin=MODE_SONGS[1];
    const d=runMode(modeSong(dor[2], IV(dor[1]), dor[3]), {}, { ...HEAR, modeEps:0.5 }).S.mode, e=runMode(modeSong(amin[2], IV(amin[1]), amin[3]), {}, { ...HEAR, tonicW:{ bass:0, chord:0, chroma:0, kk:0 } }).S.mode;
    const okD= !(d && d.id==='dorian' && d.tonic===2), okE= !(e && e.id==='natural-minor' && e.tonic===9);
    row('CONTROLS (mode)', okD && okE, `ε = 0.5: ${modeName(d)} (D dorian would be wrong); no home evidence: ${modeName(e)} (A natural-minor would be wrong)`); }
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
/* JAM-4: the chord bench (see row 13). Each chord 2 s; the chord in octave 3–4, the bass two octaves down, a tune on top (a new note every 0.3 s) */
const PROG1=[[0,''],[9,'m'],[5,''],[7,'7'],[2,'m7'],[7,'7'],[0,'maj7'],[4,'m']],
  PROG_EXT=[[0,'6'],[9,'m7'],[2,'m6'],[7,'9'],[0,'add9'],[11,'m7♭5'],[4,'7'],[9,'m9'],[5,'maj9'],[1,'dim7'],[8,'aug'],[7,'7sus4'],[2,'sus2']];
const chMask=(root, t)=>{ let m=0; for(const i of CHORDS[t].iv) m|=1<<((root+i)%12); return m; };
function benchSong(prog, bass, vox, seed=5){ const R=rng(seed), out=[], truth=[];
  for(const [root, sfx] of prog){ const t=CHORDS.findIndex(c=>c.suffix===sfx), iv=CHORDS[t].iv;
    for(let i=0;i<20;i++){ const notes=iv.map(x=>[48+root+x, 0.6]);
      if(bass==='root') notes.push([36+root,1]); else if(bass==='inv') notes.push([36+root+iv[1],1]);
      else if(bass==='walk') notes.push([36+root+[0, iv[1], iv[2], iv[2]+2][Math.floor(i/5)%4], 1]);
      if(i%3===0) R.m=[0,2,4,5,7,9,11][Math.floor(R()*7)]; notes.push([72+root+R.m, vox ? 1.1 : 0.8]);
      out.push(synthFrame(notes, 440, R, -95)); truth.push({ root, type:t }); } }
  return { out, truth }; }
function chordBench(hx={}, only=null){ const H={ ...HEAR, ...hx }, res={};
  const cases={ root:[PROG1,'root'], inv:[PROG1,'inv'], walk:[PROG1,'walk'], none:[PROG1,'none'], voice:[PROG1,'root',true], extRoot:[PROG_EXT,'root'], extWalk:[PROG_EXT,'walk'] };
  for(const [k,[prog,bass,vox]] of Object.entries(cases)){ if(only && !only.includes(k)) continue;
    const { out, truth }=benchSong(prog, bass, vox), S=hearNew(); let n=0, ex=0, nt=0, since=0, found=null; const lat=[];
    out.forEach((db,i)=>{ hearStep(S, frameOf(db, SR, 440, H), DT, {}, H); const tr=truth[i], ch=S.chord;
      since=i%20;   // each chord 20 frames
      if(since===0){ if(found!==null) lat.push(found); found=null; }
      const right= ch && chMask(ch.root, ch.type)===chMask(tr.root, tr.type);
      if(right && found===null) found=since*DT;
      if(since>=4){ n++; if(right) nt++; if(right && ch.root===tr.root && ch.type===tr.type) ex++; } });
    if(found!==null) lat.push(found); lat.sort((a,b)=>a-b);
    res[k]={ notes:Math.round(100*nt/n), exact:Math.round(100*ex/n), lat: lat.length ? +lat[Math.floor(lat.length/2)].toFixed(1) : null }; }
  return res; }
/* JAM-6: drum songs as a page reads them — spectra of 512 bins (an analyser of 1024 at 48 kHz) at a jittered ~60 Hz; a hit lifts its bands and
   decays (150 dB/s) */
const BEAT_SONGS=[{ bpm:120 }, { bpm:100 }, { bpm:128 }, { bpm:90 }, { bpm:140 }, { bpm:75 }, { bpm:170 }, { bpm:96, swing:1 }, { bpm:110, change:{ at:15, bpm:124 }, secs:40 }];
function drumSong({ bpm=120, secs=30, swing=0, seed=3, off=0.13, change=null, quiet=false }={}){ const R=rng(seed), hits=[]; let t=off, i=0;
  while(t<secs){ const p=60/(change && t>=change.at ? change.bpm : bpm);
    if(!quiet){ hits.push({ t, lo:1, hi:6, db:34 }); if(i%2===1) hits.push({ t, lo:8, hi:120, db:26 }); hits.push({ t, lo:150, hi:400, db:14 }); hits.push({ t:t+p/2+swing*p/6, lo:150, hi:400, db:12 }); }
    t+=p; i++; }
  const out=[]; let ts=0;
  while(ts<secs){ ts+=0.0167+(R()-0.5)*0.008; const db=new Float32Array(512); for(let k=0;k<512;k++) db[k]=-80+6*R();
    for(const h of hits){ const a=ts-h.t; if(a<0 || a>0.4) continue; const lv=h.db-a*150; for(let k=h.lo;k<=h.hi;k++) db[k]=Math.max(db[k], -80+lv+4*R()); }
    out.push({ t:ts, db }); }
  return { out, beats:hits.filter(h=>h.lo===1).map(h=>h.t) }; }
function beatRun(sng, B=BEAT){ const S=beatNew(B); let prev=null; const log=[];
  for(const { t, db } of sng.out){ beatStep(S, t, fluxOf(db, prev, 48000/1024, B)); prev=db; log.push({ t, nb:nextBeat(S, t), bpm:beatBpm(S) }); }
  return log; }
function beatJudge(sng, log, from=8){ let n=0, ok=0; const err=[];
  /* each beat after `from`: the tracker's next beat as seen 0.15 s before it — on a true beat (any: a half tempo lands on every other) within 40 ms */
  for(const b of sng.beats){ if(b<from) continue; const rec=log.findLast(x=>x.t<=b-0.15); if(!rec) continue; n++;
    if(rec.nb!=null){ let d=Infinity; for(const q of sng.beats) if(Math.abs(rec.nb-q)<Math.abs(d)) d=rec.nb-q; err.push(d); if(Math.abs(d)<=0.04) ok++; } }
  err.sort((a,b)=>a-b); return { hit:Math.round(100*ok/n), medErr: err.length ? Math.round(err[Math.floor(err.length/2)]*1000) : null, bpm:+log.at(-1).bpm.toFixed(1) }; }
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
    for(let i=0;i+FFT<=pcm.length;i+=hop){ const x=new Float64Array(FFT); for(let j=0;j<FFT;j++) x[j]=pcm[i+j]*W[j]; const ev=hearStep(S, frameOf(fftMag(x),SR,440), DT); if(ev.key) seen.push(`${(i/SR).toFixed(0)}s ${keyName(S.key)}`); if(ev.mode) seen.push(`${(i/SR).toFixed(0)}s mode ${modeName(S.mode)}`); }
    const same=S.key && (S.key.tonic===want.tonic && S.key.minor===want.minor), rel=S.key && !same && ((S.key.minor ? (S.key.tonic+3)%12 : (S.key.tonic+9)%12)===want.tonic) && S.key.minor!==want.minor;
    const M=S.mode && MODES.find(x=>x.id===S.mode.id), modeOk= !!M && S.mode.tonic===want.tonic && M.minor===want.minor;
    out.push({ name:id, ok:same||rel, exact:same, modeOk, msg:`${keyName(want)} wanted (song: ${set ? set.scale : '?'}) → ${keyName(S.key)}${rel?' (its relative: the same notes)':''}; mode ${modeName(S.mode)} · ${seen.join(', ')}` }); }
  return out; }

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const rows=jamHearRows(); for(const r of rows) console.log(`  ${r.ok?'✓':'✗'} ${r.name}: ${r.msg}`);
  let bad=rows.filter(r=>!r.ok).length;
  if(process.argv.includes('--clips')){ const c=await clips(); for(const r of c) console.log(`  ${r.ok?(r.exact?'✓':'≈'):'✗'} clip ${r.name}: ${r.msg}`);
    console.log(`[jam-hear] clips by MODE (JAM-2; what the field follows): ${c.filter(r=>r.modeOk).length} of ${c.length} the right home and third`);
    console.log(`[jam-hear] clips by key: ${c.filter(r=>r.exact).length} exact, ${c.filter(r=>r.ok&&!r.exact).length} relative, ${c.filter(r=>!r.ok).length} wrong of ${c.length} (a reading, not part of the verdict)`); }
  console.log(bad ? `[jam-hear] NOT A PASS — ${bad} of ${rows.length} rows` : `[jam-hear] PASS — ${rows.length} rows (synthetic, exact), controls caught`); process.exit(bad?1:0);
}
