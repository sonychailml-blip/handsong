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
import { listenFeedDbg, listenResetDbg, listenState, listenKind, listenPlaysDbg, listenBeatFeedDbg, listenBeatResetDbg, listenBeatAt, listenNow, listenClipAudio, listenTabDbg, setListenClipMusic, LISTEN } from '../../../apps/jam/listen.js';
import { jamDbg, jamPrefsDbg, jamSnapDbg, keyLabel, scaleFor, FIELD_SCALES, modeLabel } from '../../../apps/jam/jam.js';
import { applyHeard, setA4, lightControlsOpenDbg } from '../../../apps/jam/controls.js';
import { lightGlowV } from '../../../apps/jam/draw.js';
import { helpNote, helpOff, helpLevel, setHelpLevel } from '../../../apps/jam/help.js';
import { HELP } from '../../../apps/jam/pure/help.js';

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
  const diffs=[], miss=s=>diffs.push(s), keep={ scaleId, tonic, aRef, prefs:jamDbg().prefs };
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
    { const lv=helpLevel(); try{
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
        helpOff('probe:S'); listenResetDbg(); feed([chord(0,[0,4,7])], 3); }
      setHelpLevel('chord'); const c=helpNote('probe:D', D, null, base, t0); helpOff('probe:D'); if(!c || !near(c.live, base*Math.pow(2,-2/12))) miss('chord only: a D over C did not sound as C: '+JSON.stringify(c));
      setHelpLevel('free'); const f=helpNote('probe:F3', F, null, base, t0+5000); helpOff('probe:F3'); if(f!==null) miss('free: a held F was changed: '+JSON.stringify(f));
      lightControlsOpenDbg('listen'); const segs=document.querySelectorAll('#lightSheetBody .light-seg');
      const hs=[...segs].find(g=>[...g.querySelectorAll('button')].some(x=>x.textContent===t('jam.help.mute'))); if(!hs || hs.querySelectorAll('button').length!==4) miss('the sheet has no Help with four levels');
      lightControlsOpenDbg(null);
    }finally{ setHelpLevel(lv); jamPrefsDbg({ follow:true }); } }   // step 4 needs the following on (its pause is the check)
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
    { const osc=AC.createOscillator(); osc.frequency.value=440; osc.start(); let tap=null, m=null, src=null, an=null; try{ tap=AC.createMediaStreamDestination();   // stands for the recording tap (its stream only)
      if(listenClipAudio(tap.stream)!==null) miss('CONTROL clip music: a mix made with no tab');
      listenTabDbg(osc); m=listenClipAudio(tap.stream);
      if(!m || m.stream.getAudioTracks().length!==1) miss('clip music: a tab heard, the clip got no mixed sound');
      else{ src=AC.createMediaStreamSource(m.stream); an=AC.createAnalyser(); an.fftSize=2048; src.connect(an); const d=new Float32Array(an.frequencyBinCount), k=Math.round(440/(AC.sampleRate/2048));
        const heard=await until(()=>{ an.getFloatFrequencyData(d); return d[k]>-50; }, 2000); if(!heard) miss(`clip music: the tab's tone is not in the clip's sound (${d[k].toFixed(1)} dB at 440 Hz)`); }
      lightControlsOpenDbg('listen'); if(![...document.querySelectorAll('#lightSheetBody .jam-sw span')].some(x=>x.textContent===t('jam.clipMusic'))) miss('the sheet has no «Music in clips» while a tab is heard'); lightControlsOpenDbg(null);
      setListenClipMusic(false); if(listenClipAudio(tap.stream)!==null) miss('CONTROL clip music off: the tab still mixed in');
    }finally{ setListenClipMusic(jamDbg().prefs ? jamDbg().prefs.clipMusic!==false : true); if(src) src.disconnect(); if(m) m.dispose(); listenTabDbg(null); osc.stop(); osc.disconnect(); } }
    /* 4 — a key picked by hand pauses the following; CONTROL: C major heard then does not move the field */
    lightControlsOpenDbg('key'); const kb=document.querySelectorAll('#lightSheetBody .light-keys button'); kb[2].click(); lightControlsOpenDbg(null);
    if(jamDbg().prefs.follow!==false) miss('a key picked by hand did not pause the following');
    const was={ scaleId, tonic }; listenResetDbg(); feed(C_MAJ, 10); await frames(6);
    if(scaleId!==was.scaleId || tonic!==was.tonic) miss(`paused, the field still moved: ${was.scaleId}/${was.tonic} → ${scaleId}/${tonic}`);
    if(!listenState().key) miss('paused, the hearing went deaf (the key should still be heard, only not applied)');   // the lock holds the key where it was; a fresh hearing still finds one
    if(listenKind()!=='feed') miss('the probe\'s feed reads as the source «'+listenKind()+'» (a real source must never be opened here)');
  }finally{ jamPrefsDbg(keep.prefs); listenResetDbg(); if(listenKind()!=='off') miss('the source is still «'+listenKind()+'» after the row'); applyHeard(keep.tonic, keep.scaleId); setA4(keep.aRef); lightControlsOpenDbg(null); }
  return { pass:!diffs.length, diffs, note:'C major → '+FIELD_SCALES.penta.major+' / major, A minor → '+FIELD_SCALES.penta.minor+', D Dorian → minor-penta on D; the Help resolves / mutes / snaps; ahead tells a change the lag later (CONTROL); the beat found and a note snapped (CONTROL); paused by a hand\'s pick (CONTROL)' };
}
