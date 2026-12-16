/* JAM-1 row «JAM listening»: the app's own path from a heard spectrum to the note field, without a microphone — spectra built here (a C major
   progression, then A minor), fed through listen.js's step (listenFeedDbg: the very frameOf → hearStep the analyser feeds), then jam.js moves the
   field when no hand sounds: C major → C major pentatonic (the field «Pentatonic»), → C major (the field «The whole scale»), A minor → A minor
   pentatonic. The chord's notes glow (draw.js's glow changes). The pill names the key. A key picked by hand pauses the following (CONTROL: with it
   paused, the next heard key does not move the field). The listening sheet holds its source, readout and switches. No source is opened: the probe
   never asks for a microphone or a tab (the feed reads as the source 'feed', and 'off' after the row). Everything is put back.
   JAM-2: a D Dorian vamp (Dm7 Em7 Dm7 G) → the MODE governs: the field becomes D minor pentatonic (the Dorian's safest five), the pill «D Dorian».
   JAM-3: the Help on the app's own path (help.js with the chord heard): over C, an F touched sounds as played, held 0.4 s slides to E; muted;
   «chord only» sounds D as C; free changes nothing; the sheet holds the Help's four levels.
   JAM-5: ahead — while Jam plays a tab, a heard change is told the lag later (C, then G fed: C still told at once, G after the lag); CONTROL:
   not playing, the next change is told at once.
   JAM-6: the rhythm — onsets of 120 BPM fed (the tracker's own path, no source): the beat found (0.5 s, its phase); «On the beat»: a note started
   0.1 s before a beat waits for it (CONTROL: «Pulse» never waits); the sheet holds Rhythm's three choices. */
import { scaleId, tonic, aRef } from '../../../core/state.js';
import { AC } from '../../../core/audio.js';
import { t } from '../../../core/i18n.js';
import { listenFeedDbg, listenResetDbg, listenState, listenKind, listenPlaysDbg, listenBeatFeedDbg, listenBeatResetDbg, listenBeatAt, listenNow, listenClipAudio, listenTabDbg, setListenClipMusic, listenSourceDbg, listenWorkerDbg, listenWorkerDumpDbg, listenWorkerCtlDbg, setListenRhythm, listenStop, listenHiddenDbg, listenStarting, listenStart, listenDogDbg, LISTEN } from '../../../apps/light/listen.js';
import { jamDbg, jamPrefsDbg, jamSnapDbg, keyLabel, scaleFor, FIELD_SCALES, modeLabel } from '../../../apps/light/jam.js';
import { applyHeard, setA4, lightControlsOpenDbg } from '../../../apps/light/controls.js';
import { lightGlowV } from '../../../apps/light/draw.js';
import { helpNote, helpOff } from '../../../apps/light/help.js';
import { HELP } from '../../../apps/light/pure/help.js';

const N=LISTEN.fft/2, FLOOR=-115;
/* one analyser spectrum (dB) holding these MIDI notes, four partials each */
export function spectrum(notes){ const db=new Float32Array(N).fill(FLOOR), binHz=AC.sampleRate/LISTEN.fft;
  for(const m of notes){ const f=440*Math.pow(2, (m-69)/12);
    for(let h=1;h<=4;h++){ const k=Math.round(f*h/binHz); if(k<2 || k>=N-2) continue; const v=-22-7*(h-1);
      db[k]=Math.max(db[k], v); db[k-1]=Math.max(db[k-1], v-9); db[k+1]=Math.max(db[k+1], v-9); } }
  return db; }
const chord=(root, iv, bass=true)=>[...(bass ? [36+root] : []), ...iv.map(i=>60+((root+i)%12))];
export const C_MAJ=[chord(0,[0,4,7]), chord(5,[0,4,7]), chord(7,[0,4,7,10]), chord(0,[0,4,7])];
export const A_MIN=[chord(9,[0,3,7]), chord(2,[0,3,7]), chord(4,[0,4,7]), chord(9,[0,3,7])];
export const D_DOR=[chord(2,[0,3,7,10]), chord(4,[0,3,7,10]), chord(2,[0,3,7,10]), chord(7,[0,4,7])];
export function feed(prog, seconds){ const steps=Math.round(seconds/0.1), per=Math.round(steps/prog.length/2); let i=0;
  for(let s=0;s<steps;s++){ listenFeedDbg(spectrum(prog[Math.floor(s/per)%prog.length]), 0.1, false); i++; } return i; }
const frames=n=>new Promise(r=>{ let k=0; const f=()=>{ if(++k>=n) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(ok, ms=3600){ const t0=performance.now(); while(performance.now()-t0<ms){ if(ok()) return true; await frames(2); } return ok(); }

export async function checkJamListen(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], keep={ scaleId, tonic, aRef, prefs:jamDbg().prefs };
  try{
    jamPrefsDbg({ follow:true, field:'penta', glow:true, tune:false }); listenResetDbg();
    /* 1 — C major heard → C major pentatonic */
    const g0=lightGlowV(); feed(C_MAJ, 10);
    const S=listenState(); if(!S.key || S.key.tonic!==0 || S.key.minor) miss('C major progression heard as '+JSON.stringify(S.key));
    if(!(await until(()=>scaleId===FIELD_SCALES.penta.major && tonic===0))) miss(`the field did not follow C major (pentatonic): ${scaleId} on ${tonic}`);
    if(lightGlowV()===g0) miss('the chord\'s notes never glowed');
    { const p=jamDbg().pill; if(!S.key || !p.startsWith(keyLabel(S.key))) miss(`the pill reads «${p}», not the key «${S.key && keyLabel(S.key)}»`); }
    /* 2 — the whole scale */
    jamPrefsDbg({ field:'scale' }); feed(C_MAJ, 1);
    { const w=scaleFor({ tonic:0, minor:false }, 'scale'); lightControlsOpenDbg('listen');
      const segs=document.querySelectorAll('#lightSheetBody .light-seg'); if(segs.length<5) miss(`the listening sheet holds ${segs.length} switches, not 5`);
      const sc=[...segs[1].querySelectorAll('button')].find(b=>b.textContent===t('jam.notes.scale')); if(!sc) miss('no «The whole scale» button'); else sc.click();
      if(!(await until(()=>scaleId===w && tonic===0))) miss(`the field did not become ${w}: ${scaleId} on ${tonic}`);
      if(!document.querySelector('#lightSheetBody .jam-read')) miss('the sheet has no readout');
      if(document.getElementById('lightSheetTitle').textContent!==t('jam.listen')) miss('the sheet\'s title is not «'+t('jam.listen')+'»'); }
    lightControlsOpenDbg(null);
    /* 3 — A minor (after a fresh start of the hearing) → A minor pentatonic */
    jamPrefsDbg({ field:'penta' }); listenResetDbg(); feed(A_MIN, 10);
    { const K=listenState().key; if(!K || K.tonic!==9 || !K.minor) miss('A minor progression heard as '+JSON.stringify(K)); }
    if(!(await until(()=>scaleId===FIELD_SCALES.penta.minor && tonic===9))) miss(`the field did not follow A minor (pentatonic): ${scaleId} on ${tonic}`);
    /* 3b — JAM-2: a Dorian vamp → the mode governs the field */
    listenResetDbg(); feed(D_DOR, 16);
    { const M=listenState().mode; if(!M || M.id!=='dorian' || M.tonic!==2) miss('a D Dorian vamp heard as the mode '+JSON.stringify(M)); }
    if(!(await until(()=>scaleId==='minor-penta' && tonic===2))) miss(`the field did not follow D Dorian (its pentatonic: D minor-penta): ${scaleId} on ${tonic}`);
    { const p=jamDbg().pill, w=modeLabel({ id:'dorian', tonic:2 }); if(!p.startsWith(w)) miss(`the pill reads «${p}», not «${w}»`); }
    /* 3c — JAM-3: the Help */
    /* the level is set through the prefs: each heard chord re-reads prefs.help (glowSync), a bare setHelpLevel would not survive a feed */
    { const lv=jamDbg().prefs.help, setHelpLevel=v=>jamPrefsDbg({ help:v }); try{
      jamPrefsDbg({ follow:false }); applyHeard(0, 'major'); listenResetDbg(); feed([chord(0,[0,4,7])], 3);
      const S=listenState(), base=349.23, t0=performance.now(), F={ deg:3, oct:4 }, D={ deg:1, oct:4 }, near=(a,b)=>a!=null && Math.abs(a/b-1)<1e-6;
      if(!S.chord || S.chord.root!==0 || S.chord.type!==0) miss('a C chord fed, heard '+JSON.stringify(S.chord));
      setHelpLevel('resolve'); const a=helpNote('probe:F', F, null, base, t0), b0=helpNote('probe:F', F, null, base, t0+400), b=helpNote('probe:F', F, null, base, t0+400+HELP.slideMs+10); helpOff('probe:F');
      if(a!==null) miss('resolve: an F just touched over C was changed: '+JSON.stringify(a));
      if(!b || !near(b.live, base*Math.pow(2,-1/12))) miss('resolve: an F held 0.4 s over C did not slide to E: '+JSON.stringify(b)+' (mid-slide '+JSON.stringify(b0)+')');
      setHelpLevel('mute'); const m=helpNote('probe:F2', F, null, base, t0); helpOff('probe:F2'); if(!m || m.vol!==0) miss('mute: an F over C still sounds: '+JSON.stringify(m));
      /* JAM-7: a finger sliding E → F keeps sounding E (the sound never breaks); once F may sound (an F chord), F itself */
      { const E={ deg:2, oct:4 }, bE=329.63; helpNote('probe:S', E, null, bE, t0); const h=helpNote('probe:S', F, null, base, t0+50);
        if(!h || h.vol!==null || !near(h.live, bE)) miss('mute: an F reached by sliding from E did not keep sounding E: '+JSON.stringify(h));
        listenResetDbg(); feed([chord(5,[0,4,7])], 3); const S2=listenState();
        if(!S2.chord || S2.chord.root!==5) miss('an F chord fed, heard '+JSON.stringify(S2.chord));
        else{ const g=helpNote('probe:S', F, null, base, t0+100); if(g!==null) miss('mute: the slid F still sounds E over an F chord: '+JSON.stringify(g)); }
        helpOff('probe:S');
        /* JAM-10: E sounding over C, then an E♭ chord (E rubs on E♭): E fades out over fadeMs, never a cut; CONTROL: a fresh E there is silent at once */
        listenResetDbg(); feed([chord(0,[0,4,7])], 3); const Ev={ ...E, vol:0.8 }, a0=helpNote('probe:G', Ev, null, bE, t0);
        listenResetDbg(); feed([chord(3,[0,4,7])], 3); const S3=listenState();
        if(!S3.chord || S3.chord.root!==3) miss('an E♭ chord fed, heard '+JSON.stringify(S3.chord));
        else{ const g1=helpNote('probe:G', Ev, null, bE, t0+HELP.fadeMs/2), g2=helpNote('probe:G', Ev, null, bE, t0+HELP.fadeMs/2+HELP.fadeMs), f0=helpNote('probe:G2', Ev, null, bE, t0);
          if(a0!==null || !g1 || !(g1.vol>0.2 && g1.vol<0.6) || !g2 || g2.vol!==0) miss(`mute: a sounding E did not fade over E♭ (${JSON.stringify([a0, g1, g2])})`);
          if(!f0 || f0.vol!==0) miss('CONTROL mute: a fresh E over E♭ sounds: '+JSON.stringify(f0)); }
        helpOff('probe:G'); helpOff('probe:G2'); listenResetDbg(); feed([chord(0,[0,4,7])], 3); }
      setHelpLevel('chord'); const c=helpNote('probe:D', D, null, base, t0); helpOff('probe:D'); if(!c || !near(c.live, base*Math.pow(2,-2/12))) miss('chord only: a D over C did not sound as C: '+JSON.stringify(c));
      setHelpLevel('free'); const f=helpNote('probe:F3', F, null, base, t0+5000); helpOff('probe:F3'); if(f!==null) miss('free: a held F was changed: '+JSON.stringify(f));
      lightControlsOpenDbg('listen'); const segs=document.querySelectorAll('#lightSheetBody .light-seg');
      const hs=[...segs].find(g=>[...g.querySelectorAll('button')].some(x=>x.textContent===t('jam.help.mute'))); if(!hs || hs.querySelectorAll('button').length!==4) miss('the sheet has no Help with four levels');
      lightControlsOpenDbg(null);
    }finally{ jamPrefsDbg({ help:lv, follow:true }); } }   // step 4 needs the following on (its pause is the check)
    /* 3d — JAM-5: ahead of a tab's music */
    { try{ listenResetDbg(); const lag=listenPlaysDbg(true), ms=lag*1000+200; if(!(lag>0)) miss('ahead: no lag while Jam plays a tab: '+lag);
      feed([chord(0,[0,4,7])], 3); await wait(ms); const c0=listenState().chord; if(!c0 || c0.root!==0) miss('ahead: a C chord fed, told '+JSON.stringify(c0));
      feed([chord(7,[0,4,7])], 1.5); const now=listenState().chord; if(!now || now.root!==0) miss(`ahead: the G was told at once (it should wait ${lag} s): `+JSON.stringify(now));
      await wait(ms); const later=listenState().chord; if(!later || later.root!==7) miss('ahead: the G was never told: '+JSON.stringify(later));
      listenPlaysDbg(false); feed([chord(5,[0,4,7])], 1.5); const ctl=listenState().chord; if(!ctl || ctl.root!==5) miss('CONTROL (not ahead): the F was not told at once: '+JSON.stringify(ctl));
    }finally{ listenPlaysDbg(false); listenResetDbg(); } }
    /* 3e — JAM-6: the rhythm */
    { try{ listenBeatResetDbg(true); const t0=listenNow(), P=0.5, beat0=t0+0.1, near=(x,y,e)=>Math.abs(x-y)<=e;
      for(let x=t0-9;x<=t0;x+=0.01){ const ph=((beat0-x)%P+P)%P; listenBeatFeedDbg(x, ph<0.006 || ph>P-0.004 ? 1 : 0.02); }
      const now=listenNow(), b=listenBeatAt(now), off=b ? ((b.next-beat0)%P+P)%P : null;
      if(!b || !near(b.period, P, 0.01) || !(off<0.03 || off>P-0.03)) miss(`rhythm: 120 BPM fed (a beat at ${(beat0-now).toFixed(3)} s from now), found ${JSON.stringify(b)}`);
      jamPrefsDbg({ rhythm:'snap' }); const g=jamSnapDbg();
      if(now-t0>0.09) miss(`rhythm: the feed took ${(now-t0).toFixed(3)} s — the snap check needs it under 0.09 s`);
      else if(g==null || !near(g, beat0, 0.03)) miss(`rhythm «On the beat»: a note started ${(beat0-listenNow()).toFixed(3)} s before a beat should wait for it; waits for ${g==null ? 'nothing' : (g-listenNow()).toFixed(3)+' s'}`);
      jamPrefsDbg({ rhythm:'pulse' }); if(jamSnapDbg()!=null) miss('CONTROL «Pulse»: a note still waits for the beat');
      lightControlsOpenDbg('listen'); const rs=[...document.querySelectorAll('#lightSheetBody .light-seg')].find(g=>[...g.querySelectorAll('button')].some(x=>x.textContent===t('jam.rhythm.snap')));
      if(!rs || rs.querySelectorAll('button').length!==3) miss('the sheet has no Rhythm with three choices'); lightControlsOpenDbg(null);
    }finally{ jamPrefsDbg({ rhythm:'off' }); listenBeatResetDbg(false); } }
    /* 3f — JAM-9: the tab's music in the clip (a 440 Hz tone stands for the tab): the mixed track carries it; CONTROLS: no tab, the switch off */
    { const osc=AC.createOscillator(); osc.frequency.value=440; osc.start(); const mine=AC.createOscillator(); mine.frequency.value=660; mine.start(); let tap=null, m=null, src=null, an=null; try{ tap=AC.createMediaStreamDestination(); mine.connect(tap);   // stands for the recording tap (its stream only) and Jam's own sound
      if(listenClipAudio(tap.stream)!==null) miss('CONTROL clip music: a mix made with no tab');
      listenTabDbg(osc); m=listenClipAudio(tap.stream);
      if(!m || m.stream.getAudioTracks().length!==1) miss('clip music: a tab heard, the clip got no mixed sound');
      else{ src=AC.createMediaStreamSource(m.stream); an=AC.createAnalyser(); an.fftSize=2048; src.connect(an); const d=new Float32Array(an.frequencyBinCount), k=Math.round(440/(AC.sampleRate/2048));
        const heard=await until(()=>{ an.getFloatFrequencyData(d); return d[k]>-50; }, 2000); if(!heard) miss(`clip music: the tab's tone is not in the clip's sound (${d[k].toFixed(1)} dB at 440 Hz)`);
        /* JAM-10: the tab closed while a clip records — the listening stops, the clip goes on with Jam's own sound; its end lets go without an error */
        else{ const k2=Math.round(660/(AC.sampleRate/2048)); listenStop(); const gone=await until(()=>{ an.getFloatFrequencyData(d); return d[k]<-80 && d[k2]>-50; }, 2000);
          if(!gone || listenKind()!=='off') miss(`clip music: after the tab ended the clip should keep Jam's sound alone (440 Hz ${d[k].toFixed(1)} dB, 660 Hz ${d[k2].toFixed(1)} dB, ${listenKind()})`);
          try{ m.dispose(); m=null; }catch(e){ miss('clip music: letting go of the mix after the tab ended threw '+e); }
          listenTabDbg(osc); m=listenClipAudio(tap.stream); } }
      lightControlsOpenDbg('listen'); if(![...document.querySelectorAll('#lightSheetBody .jam-sw span')].some(x=>x.textContent===t('jam.clipMusic'))) miss('the sheet has no «Music in clips» while a tab is heard'); lightControlsOpenDbg(null);
      setListenClipMusic(false); if(listenClipAudio(tap.stream)!==null) miss('CONTROL clip music off: the tab still mixed in');
    }finally{ setListenClipMusic(jamDbg().prefs ? jamDbg().prefs.clipMusic!==false : true); if(src) src.disconnect(); if(m) m.dispose(); listenTabDbg(null); osc.stop(); osc.disconnect(); mine.stop(); mine.disconnect(); } }
    /* 3i — JAM-10: a source being switched (the browser's question still open) reads as listening for the lesson — Part 3 must not end;
       CONTROL: once the start failed (here: refused), it reads as not listening. No real source is opened: the browser's question is stubbed */
    { const md=navigator.mediaDevices; let no=null; const own=Object.prototype.hasOwnProperty.call(md, 'getUserMedia'), gum0=md.getUserMedia;
      try{ md.getUserMedia=()=>new Promise((_, rej)=>{ no=rej; }); const p=listenStart('mic'); await wait(30);
        const L1=jamDbg().look; if(!listenStarting() || listenKind()!=='off' || !L1.listening || L1.chord) miss(`switching: while the browser asks, the lesson reads ${JSON.stringify(L1)} (starting ${listenStarting()}, ${listenKind()})`);
        if(no) no(new DOMException('probe', 'NotAllowedError')); const r=await p;
        if(r!=='denied' || listenStarting() || jamDbg().look.listening) miss(`CONTROL switching refused: ${r}, starting ${listenStarting()}, listening ${jamDbg().look.listening}`);
      }finally{ if(own) md.getUserMedia=gum0; else delete md.getUserMedia; listenStop(true); } }
    /* 3g — JAM-10: the hearing worker on a live source (a real-time row: only a live source proves the audio thread → worker → page wiring).
       C2 + C4 E4 G4: the worker starts, hears C major, its spectrum equals the browser analyser's at the chord's peaks (< 1 dB; CONTROL: the
       worker without its window differs > 3 dB); then clicks every 0.5 s with Rhythm on: the beat it reports has that period and phase */
    { const g=AC.createGain(); g.gain.value=0.25; const oscs=[65.41,261.63,329.63,392].map(f=>{ const o=AC.createOscillator(); o.frequency.value=f; o.connect(g); o.start(); return o; });
      const an=AC.createAnalyser(); an.fftSize=LISTEN.fft; an.smoothingTimeConstant=0; g.connect(an); let clk=null, cg=null;
      try{ const ok=await listenSourceDbg(g); if(!ok || !listenWorkerDbg().on) miss('worker: did not start ('+listenWorkerDbg().why+')');
        else{ if(!(await until(()=>{ const c=listenState().chord; return !!c && c.root===0 && c.type===0; }, 6000))) miss('worker: a C major chord played, heard '+JSON.stringify(listenState().chord));
          /* compared only once the worker's last spectrum came from a FULL ring (≥ 2 windows heard): right after the start its window still holds zeros */
          let full=false; for(let i=0;i<40 && !full;i++){ const d=await listenWorkerDumpDbg(); full=!!d && d.total>=2*LISTEN.fft; if(!full) await wait(100); }
          if(!full) miss('worker: its ring never filled (4 s)');
          const cmp=async ()=>{ const d=await listenWorkerDumpDbg(), a=new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(a); if(!d) return NaN; const bin=AC.sampleRate/LISTEN.fft; let worst=0;
            for(const f of [261.63,329.63,392]){ const k=Math.round(f/bin), pw=Math.max(d.db[k-1],d.db[k],d.db[k+1]), pa=Math.max(a[k-1],a[k],a[k+1]); worst=Math.max(worst, Math.abs(pw-pa)); } return worst; };
          const w1=await cmp(); if(!(w1<1)) miss(`worker: its spectrum differs from the analyser's by ${w1.toFixed(2)} dB at the chord's peaks`);
          listenWorkerCtlDbg({ rect:true }); await wait(300); const w2=await cmp(); listenWorkerCtlDbg({ rect:false }); if(!(w2>3)) miss(`CONTROL worker: without its window it still matched the analyser (${w2.toFixed(2)} dB)`);
          notes.push(`worker = analyser within ${w1.toFixed(2)} dB (no window: ${w2.toFixed(1)} dB)`);
          /* the beat: a click (a bright buzz, 40 ms) every 0.5 s */
          for(const o of oscs) o.disconnect(); cg=AC.createGain(); cg.gain.value=0; clk=AC.createOscillator(); clk.type='square'; clk.frequency.value=180; clk.connect(cg); cg.connect(g); clk.start();
          const T0=AC.currentTime+0.1, P=0.5; for(let i=0;i<40;i++){ const t=T0+i*P; cg.gain.setValueAtTime(0.9,t); cg.gain.linearRampToValueAtTime(0,t+0.04); }
          setListenRhythm(true); let b=null;
          const got=await until(()=>{ b=listenBeatAt(listenNow()); return !!b && Math.abs(b.period-P)<0.01; }, 14000);
          const off= b ? (((b.next-T0)%P)+P)%P : null;
          if(!got || !(off<0.04 || off>P-0.04)) miss(`worker beat: clicks every ${P} s, found ${JSON.stringify(b)} (phase off by ${off==null ? '—' : off.toFixed(3)} s)`);
          else notes.push(`worker beat: ${(60/b.period).toFixed(1)} BPM, phase within ${(Math.min(off, P-off)*1000).toFixed(0)} ms`);
          /* 3h — JAM-10, the page hidden longer than the watchdog's wait, then shown: the worker stays (its silence while hidden is no failure);
             CONTROL: a worker that really goes quiet while the page shows hands over to the main thread, which goes on hearing */
          setListenRhythm(false); listenHiddenDbg(true); await wait(LISTEN.workerQuietMs+600); listenHiddenDbg(false); listenDogDbg(); await wait(1200);   // the watchdog looks the moment the page shows (its tick could come then)
          { const W=listenWorkerDbg(); if(!W.on) miss('hidden then shown: the worker was dropped ('+W.why+')'); }
          listenWorkerCtlDbg({ hidden:true }); const fell=await until(()=>!listenWorkerDbg().on, LISTEN.workerQuietMs+2500);
          if(!fell || !/silent/.test(listenWorkerDbg().why) || listenKind()!=='test') miss('CONTROL: a silent worker did not hand over ('+listenWorkerDbg().why+', '+listenKind()+')');
          else notes.push('hidden '+((LISTEN.workerQuietMs+600)/1000)+' s: the worker stays; a silent one hands over');
          /* a context the system suspended is woken when the page shows again; CONTROL: not while it stays hidden */
          await AC.suspend(); listenHiddenDbg(true); await wait(150); const st0=AC.state; listenHiddenDbg(false);
          const woke=await until(()=>AC.state==='running', 2000); if(st0!=='suspended' || !woke) miss(`a suspended context: hidden ${st0} (should stay suspended), shown → ${AC.state}`); } }
      finally{ listenHiddenDbg(null); if(AC.state==='suspended') await AC.resume(); setListenRhythm(false); listenStop(true); for(const o of oscs){ o.stop(); o.disconnect(); } if(clk){ clk.stop(); clk.disconnect(); } if(cg) cg.disconnect(); g.disconnect(); an.disconnect(); } }
    /* 4 — a key picked by hand pauses the following; CONTROL: C major heard then does not move the field */
    lightControlsOpenDbg('key'); const kb=document.querySelectorAll('#lightSheetBody .light-keys button'); kb[2].click(); lightControlsOpenDbg(null);
    if(jamDbg().prefs.follow!==false) miss('a key picked by hand did not pause the following');
    const was={ scaleId, tonic }; listenResetDbg(); feed(C_MAJ, 10); await frames(6);
    if(scaleId!==was.scaleId || tonic!==was.tonic) miss(`paused, the field still moved: ${was.scaleId}/${was.tonic} → ${scaleId}/${tonic}`);
    if(!listenState().key) miss('paused, the hearing went deaf (the key should still be heard, only not applied)');   // the lock holds the key where it was; a fresh hearing still finds one
    if(listenKind()!=='feed') miss('the probe\'s feed reads as the source «'+listenKind()+'» (a real source must never be opened here)');
  }finally{ jamPrefsDbg(keep.prefs); listenResetDbg(); if(listenKind()!=='off') miss('the source is still «'+listenKind()+'» after the row'); applyHeard(keep.tonic, keep.scaleId); setA4(keep.aRef); lightControlsOpenDbg(null); }
  return { pass:!diffs.length, diffs, note:notes.join(' · ')+' · C major → '+FIELD_SCALES.penta.major+' / major, A minor → '+FIELD_SCALES.penta.minor+', D Dorian → minor-penta on D; the Help resolves / mutes / snaps; ahead tells a change the lag later (CONTROL); the beat found and a note snapped (CONTROL); paused by a hand\'s pick (CONTROL)' };
}
