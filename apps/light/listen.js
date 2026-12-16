/* JAM-1 — WHAT JAM HEARS: a microphone, or a browser tab's sound (Chrome and Edge on a computer: the person picks the tab and ticks «Share tab
   audio»). The stream goes into an analyser on the app's own audio context — never recorded, never stored, never sent (rule #33: the sound is
   read here, ten times a second, as numbers that stay in memory). A tab's picture, which the browser shares with its sound, is switched off at
   once and never read. The analysis itself is pure (pure/hear.js); this module only feeds it and tells what changed.
   JAM-5 — AHEAD: a tab's sound is asked WITHOUT the browser playing it (suppressLocalAudioPlayback); Jam plays it to the speakers itself,
   `aheadS` late, so the hearing runs ahead of what the person hears and the chord is known as it sounds. What is heard is told `aheadS − leadS`
   late (the hearing's own typical delay is leadS). A browser that ignores the request plays the tab itself: then Jam plays nothing (no echo).
   A microphone is never played. JAM-9 (the founder): a clip carries the tab's music as heard (`listenClipAudio`; a switch, on by default) — a
   microphone's sound never goes into a clip; while the clip's card plays, the live music is ducked (`setListenDuck`).
   JAM-6 — THE BEAT (an option, off by default): a second, small analyser read a hundred times a second gives the onset strength (pure/beat.js);
   beats are told on the SCHEDULE timeline (the audio context's clock, where a note scheduled at T is heard T + outputLatency later).
   JAM-10 — THE HEARING WORKER (the founder: only if it never slows the hands or a note's start; the main thread runs both, and here also the hands'
   detection): a tap on the audio thread (worklets/hear-tap-worklet.js) hands the samples straight to a worker (hear-worker.js), which does
   what step() and beatRead() did — the same spectrum (pure/fft.js), the same pure hearing and beat — and posts the state back; this module
   mirrors it (S, the beat's SBw) and tells as before. Where a worklet or a module worker cannot start (or the worker goes silent), the old
   main-thread path runs, unchanged. */
import { AC } from '../../core/audio.js';
import { aRef } from '../../core/state.js';
import { HEAR, frameOf, hearNew, hearStep, hearTuned, hearReset } from './pure/hear.js';
import { BEAT, fluxOf, beatNew, beatStep, beatReset, nextBeat, beatBpm } from './pure/beat.js';

export const LISTEN=Object.freeze({ fft:16384, stepMs:100, levelFloorDb:-90, aheadS:0.4, leadS:0.3, fadeS:0.04, beatFft:1024, beatMs:10, micInS:0.01, workerQuietMs:3000 });
let stream=null, srcNode=null, an=null, sink=null, buf=null, timer=0, last=0, kind='off', S=hearNew(), level=-120, err=null;
let ahead=true, musicVol=0.8, plays=false, dl=null, music=null, duckG=null, ducked=false, clipMusic=true;   // JAM-5: the tab played by Jam; JAM-9: its duck, clips
const lagT=new Set();
let rhythm=false, anB=null, bufB=null, prevB=null, timerB=0;
const SB=beatNew(BEAT);
let wk=null, wkTap=null, wkOn=false, wkWhy='', wkCost=null, wkLast=0, wkDog=0, tapLoad=null, useWorker=true, wkDump=null;
const SBw={ B:BEAT, period:0, next:null, conf:0 };   // JAM-10: the worker's beat, mirrored (nextBeat / beatBpm read only these)
let ownNow=()=>false, lock=false, starting=false;
const subs=[];
export const onHeard=f=>{ subs.push(f); };   // f(ev, state) after every step that changed something (key, chord, tune, mode — JAM-2), and on start / stop
const tell=ev=>{ for(const f of subs){ try{ f(ev, S); }catch(e){ console.warn('[jam] a listener failed', e); } } };   // eslint-disable-line no-console
export const listenKind=()=>kind, listenState=()=> listenLagS()>0 ? told : S, listenLevel=()=>level, listenError=()=>err;
/* JAM-5: Jam plays the tab (the browser does not); the lag of what is told; the switch and the music's volume */
export const listenPlays=()=>plays, listenLagS=()=> plays && ahead ? Math.max(0, LISTEN.aheadS-LISTEN.leadS) : 0;
export function setListenAhead(on){ ahead=!!on; if(!dl) return; const t=AC.currentTime, f=LISTEN.fadeS;   // a short fade hides the jump in time
  music.gain.cancelScheduledValues(t); music.gain.setValueAtTime(music.gain.value, t); music.gain.linearRampToValueAtTime(0, t+f);
  dl.delayTime.setValueAtTime(ahead ? LISTEN.aheadS : 0, t+f); music.gain.linearRampToValueAtTime(musicVol, t+2*f); if(!ahead) unlag(); }
export function setListenMusicVol(v){ musicVol=Math.max(0, Math.min(1, +v||0)); if(music){ const t=AC.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(musicVol, t, 0.03); } }
/* JAM-9: a clip's sound = Jam's own (the recording tap's stream) + the tab's music as the person hears it (Jam's delayed copy, or the tab as the
   browser plays it), summed under a safety limiter (two full-scale sources must not clip the file); null — nothing to add (no tab, the switch off).
   Both enter through stream sources, so they keep their alignment. Never a microphone. */
export const setListenClipMusic=on=>{ clipMusic=!!on; };
export function listenClipAudio(tapStream){
  if(!clipMusic || kind!=='tab' || !srcNode || !tapStream) return null;
  const mix=AC.createMediaStreamDestination(), lim=AC.createDynamicsCompressor(), a=AC.createMediaStreamSource(tapStream), mt=AC.createMediaStreamDestination();
  lim.threshold.value=-3; lim.knee.value=0; lim.ratio.value=20; lim.attack.value=0.002; lim.release.value=0.15;
  const from= plays ? music : srcNode; from.connect(mt); const b=AC.createMediaStreamSource(mt.stream);
  a.connect(lim); b.connect(lim); lim.connect(mix);
  return { stream:mix.stream, dispose:()=>{ try{ from.disconnect(mt); }catch(e){} try{ a.disconnect(); b.disconnect(); lim.disconnect(); }catch(e){} } };
}
/* JAM-9: the live music silent while a clip's card plays (only a tab Jam plays itself can be ducked) */
export function setListenDuck(on){ ducked=!!on; if(duckG){ const t=AC.currentTime; duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(ducked ? 0 : 1, t, 0.04); } }
/* what was last told (while ahead, listenState() answers it: the hearing itself runs lag seconds ahead of it) */
const snapOf=()=>({ key:S.key, mode:S.mode, chord:S.chord, tuneC:S.tuneC });
let told=snapOf();
/* JAM-6: the beat — on only while asked (the sheet's Rhythm); its analyser joins the running source */
export function setListenRhythm(on){ rhythm=!!on; if(wk) wk.postMessage({ set:{ rhythm } }); beatWire(); }
function beatWire(){ const want= rhythm && !!srcNode && !wkOn;
  if(want && !anB){ anB=AC.createAnalyser(); anB.fftSize=LISTEN.beatFft; anB.smoothingTimeConstant=0; srcNode.connect(anB); anB.connect(sink);
    bufB=new Float32Array(anB.frequencyBinCount); prevB=null; beatReset(SB); timerB=setInterval(beatRead, LISTEN.beatMs); }
  else if(!want && anB){ clearInterval(timerB); timerB=0; try{ anB.disconnect(); if(srcNode) srcNode.disconnect(anB); }catch(e){} anB=null; bufB=null; prevB=null; beatReset(SB); } }
function beatRead(){ if(!anB || isHidden()) return; const c0=performance.now(); anB.getFloatFrequencyData(bufB);
  const v=fluxOf(bufB, prevB, AC.sampleRate/LISTEN.beatFft, BEAT); prevB= prevB ? (prevB.set(bufB), prevB) : Float32Array.from(bufB); beatStep(SB, AC.currentTime, v); costAdd('b', c0); }
/* the shift from the analysis clock to the schedule timeline: a tab Jam plays sounds aheadS later; a microphone heard the music before (its input
   and Jam's output latency); a tab the browser plays sounds as it is read */
const beatShift=()=> plays ? (ahead ? LISTEN.aheadS : 0) : kind==='mic' ? -(LISTEN.micInS+(AC.outputLatency||AC.baseLatency||0)) : 0;
/* the beats around schedule time T: { prev, next, period } or null (no sure beat) */
export function listenBeatAt(T){ if(!rhythm) return null; const B= wkOn ? SBw : SB, sh=beatShift(), n=nextBeat(B, T-sh); if(n==null) return null; return { next:n+sh, prev:n+sh-B.period, period:B.period }; }
export const listenBpm=()=> rhythm ? beatBpm(wkOn ? SBw : SB) : 0;
/* the schedule clock (the audio context's time) and how much later a sound scheduled now is heard */
export const listenNow=()=> AC ? AC.currentTime : 0, listenOutLat=()=> AC ? (AC.outputLatency||AC.baseLatency||0) : 0;
/* probe only: one onset-strength sample at analysis time t (the rows drive the tracker without a source) */
export const listenBeatFeedDbg=(t, v)=>{ rhythm=true; beatStep(SB, t, v); return SB; };
export const listenBeatResetDbg=on=>{ beatReset(SB); rhythm=!!on; beatWire(); };
function unlag(){ for(const id of lagT) clearTimeout(id); lagT.clear(); told=snapOf(); }
/* tell a change now, or — while ahead — when the person hears it */
function heard(ev){ if(!(ev.key || ev.chord || ev.tune || ev.mode)) return; const snap=snapOf(), lag=listenLagS();
  if(!(lag>0)){ told=snap; tell(ev); return; }
  const id=setTimeout(()=>{ lagT.delete(id); told=snap; tell(ev); }, lag*1000); lagT.add(id); }
export const setListenOwn=f=>{ ownNow= typeof f==='function' ? f : ()=>false; };   // Jam's own notes sounding now (a microphone hears them too)
export const setListenLock=v=>{ lock=!!v; };
export const listenTuned=()=>{ hearTuned(S); if(wk) wk.postMessage({ tuned:true }); };
/* can this browser give a tab's sound? (a phone cannot share a tab; Safari shares no tab audio) */
export const tabAudioOffered=()=>!!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !/^((?!chrome|android|crios|edg).)*safari/i.test(navigator.userAgent);
export const micOffered=()=>!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

/* JAM-10: what the listening costs the MAIN thread (the hands' frames and the notes' attacks run there): calls, total and longest, per kind */
const cost={ h:{ n:0, ms:0, max:0 }, b:{ n:0, ms:0, max:0 } };
function costAdd(k, c0){ const d=performance.now()-c0, c=cost[k]; c.n++; c.ms+=d; if(d>c.max) c.max=d; }
export const listenCostDbg=reset=>{ const r=JSON.parse(JSON.stringify(cost)); if(reset) for(const c of Object.values(cost)){ c.n=0; c.ms=0; c.max=0; } return r; };   // probe / measuring only
function step(){
  if(!an) return; const now=performance.now(), dt=Math.min(0.5, Math.max(0.02, (now-(last||now-LISTEN.stepMs))/1000)); last=now;
  an.getFloatFrequencyData(buf);
  const fr=frameOf(buf, AC.sampleRate, aRef, HEAR); level= fr.top>-200 ? fr.top : -120;
  heard(hearStep(S, fr, dt, { own: kind==='mic' && ownNow(), lock }, HEAR)); costAdd('h', now);
}
/* JAM-10: the worker path — true when it runs (the tap joins the source; its samples never pass this thread) */
async function workerWire(src){
  if(!useWorker){ wkWhy='off (asked)'; return false; }
  if(!AC.audioWorklet || typeof AudioWorkletNode!=='function' || typeof Worker!=='function' || typeof MessageChannel!=='function'){ wkWhy='not offered'; return false; }
  try{ if(!tapLoad) tapLoad=AC.audioWorklet.addModule(new URL('./worklets/hear-tap-worklet.js', import.meta.url)); await tapLoad; }
  catch(e){ tapLoad=null; wkWhy='no worklet'; return false; }
  if(srcNode!==src) return false;   // stopped while the module loaded
  try{ wk=new Worker(new URL('./hear-worker.js', import.meta.url), { type:'module' });
    const ch=new MessageChannel(); wkTap=new AudioWorkletNode(AC, 'jam-hear-tap', { numberOfInputs:1, numberOfOutputs:1, outputChannelCount:[1] });
    wk.onmessage=e=>workerMsg(e.data); wk.onerror=()=>workerFail('error');
    wk.postMessage({ init:{ sr:AC.sampleRate, fft:LISTEN.fft, stepS:LISTEN.stepMs/1000, beatFft:LISTEN.beatFft, beatHopS:LISTEN.beatMs/1000, a4:aRef, rhythm, hidden:isHidden(), own:false, lock }, port:ch.port2 }, [ch.port2]);
    wkTap.port.postMessage({ port:ch.port1 }, [ch.port1]);
    src.connect(wkTap); wkTap.connect(sink);
  }catch(e){ workerDown(); wkWhy='no worker'; return false; }
  wkOn=true; wkWhy='worker'; wkLast=performance.now(); clearInterval(wkDog);
  wkDog=setInterval(dog, 500);
  return true;
}
function dog(){ if(wkOn && !isHidden() && performance.now()-wkLast>LISTEN.workerQuietMs) workerFail('silent'); }   // a worker that stops answering hands over
export const listenDogDbg=()=>{ dog(); return wkOn; };   // probe only: the watchdog's look, now
function workerMsg(m){
  if(!m || !wkOn) return; wkLast=performance.now();
  if(m.beat){ Object.assign(SBw, m.beat); return; }
  if(m.dump){ const f=wkDump; wkDump=null; if(f) f(m.dump); return; }
  if(m.ev){ const c0=wkLast; Object.assign(S, m.S); level=m.level; wkCost=m.cost; heard(m.ev);
    wk.postMessage({ set:{ own: kind==='mic' && ownNow() ? [...ownNow()] : false, lock, a4:aRef, hidden:isHidden() } }); costAdd('h', c0); }
}
function workerDown(){ clearInterval(wkDog); wkDog=0; try{ if(wkTap){ wkTap.port.postMessage({ stop:true }); wkTap.disconnect(); if(srcNode) srcNode.disconnect(wkTap); } }catch(e){}
  if(wk) wk.terminate(); wk=null; wkTap=null; wkOn=false; SBw.period=0; SBw.next=null; SBw.conf=0; const f=wkDump; wkDump=null; if(f) f(null); }
/* the worker failed or went silent: the main thread takes the hearing over (the source keeps playing) */
function workerFail(why){ if(!wkOn) return; workerDown(); wkWhy='fell back: '+why; if(srcNode){ mainWire(); beatWire(); } }
/* the old path: an analyser read on this thread (JAM-1 … JAM-9) */
function mainWire(){ an=AC.createAnalyser(); an.fftSize=LISTEN.fft; an.smoothingTimeConstant=0; srcNode.connect(an); an.connect(sink);
  buf=new Float32Array(an.frequencyBinCount); last=0; timer=setInterval(()=>{ if(!isHidden()) step(); }, LISTEN.stepMs); }
/* JAM-10: the page hidden / shown (a phone's other app, another tab). Back: the worker's silence while hidden is not a failure (its watchdog
   starts over), and a context the system suspended is woken (a phone may suspend it; where only a touch may wake it, the next touch does) */
let hidDbg=null;
const isHidden=()=> hidDbg!=null ? hidDbg : typeof document!=='undefined' && document.hidden;
function onVis(){ const h=isHidden(); if(wk) wk.postMessage({ set:{ hidden:h } }); if(h) return; wkLast=performance.now(); wake(); }
function wake(){ if(AC && AC.state!=='running' && AC.state!=='closed'){ try{ const p=AC.resume(); if(p && p.catch) p.catch(()=>{}); }catch(e){} } }
if(typeof document!=='undefined'){ document.addEventListener('visibilitychange', onVis); document.addEventListener('pointerdown', wake, { passive:true }); }
export const listenHiddenDbg=h=>{ hidDbg= h==null ? null : !!h; onVis(); };   // probe only: as if the page were hidden (true), shown (false), real (null)
/* measuring and probes: which path runs and the worker's own cost; the worker path asked or not (from the next start); the worker's last spectrum */
export const listenWorkerDbg=()=>({ on:wkOn, why:wkWhy, cost:wkCost });
export const listenWorkerSet=on=>{ useWorker=!!on; };
export const listenWorkerDumpDbg=()=> new Promise(res=>{ if(!wk){ res(null); return; } wkDump=res; wk.postMessage({ dump:true }); });
/* probe only: hear a given node (a test source) the way a microphone is heard — through the worker when it starts; → true when the worker runs */
export async function listenSourceDbg(node){ listenStop(true); srcNode=node; sink=AC.createGain(); sink.gain.value=0; sink.connect(AC.destination);
  const ok=await workerWire(node); if(srcNode!==node) return false; if(!ok) mainWire(); kind='test'; hearReset(S); unlag(); beatWire(); return ok; }
export const listenWorkerCtlDbg=o=>{ if(wk) wk.postMessage({ set:o }); };   // a probe CONTROL: { rect:true } — no window
const RAW={ echoCancellation:false, noiseSuppression:false, autoGainControl:false };
/* start listening to 'mic' or 'tab' (call it from the person's tap: a tab's choice needs one). Resolves to null, or the reason in a word:
   'denied' (no permission), 'noaudio' (a tab shared without its sound), 'none' (nothing offered here), 'failed' */
export async function listenStart(k){ starting=true; try{ return await startOn(k); }finally{ starting=false; } }
/* JAM-10: true while a start waits (the browser's picker, the permission): a source being switched is not «stopped listening» (the lesson goes on) */
export const listenStarting=()=>starting;
async function startOn(k){
  listenStop(true); err=null;
  try{
    if(k==='mic'){ if(!micOffered()) return (err='none'); stream=await navigator.mediaDevices.getUserMedia({ audio:RAW, video:false }); }
    else if(k==='tab'){ if(!tabAudioOffered()) return (err='none');
      stream=await navigator.mediaDevices.getDisplayMedia({ video:true, audio:{ ...RAW, suppressLocalAudioPlayback:true }, preferCurrentTab:false, selfBrowserSurface:'exclude', systemAudio:'include', surfaceSwitching:'include' });
      for(const v of stream.getVideoTracks()) v.enabled=false;   // the picture is never read; the sound alone is listened to
      if(!stream.getAudioTracks().length){ listenStop(true); return (err='noaudio'); } }
    else return (err='none');
  }catch(e){ stream=null; err= e && (e.name==='NotAllowedError' || e.name==='SecurityError') ? 'denied' : 'failed'; tell({ start:true }); return err; }
  { const st=stream; for(const t of st.getAudioTracks()) t.addEventListener('ended', ()=>{ if(stream===st) listenStop(); }, { once:true }); }   // the person stopped sharing (the browser's bar, the tab closed), the microphone unplugged — watched from the first moment
  if(AC.state==='suspended'){ try{ await AC.resume(); }catch(e){} }
  srcNode=AC.createMediaStreamSource(stream);
  sink=AC.createGain(); sink.gain.value=0; sink.connect(AC.destination);   // keeps the hearing's nodes pulled in every browser; silent
  const src=srcNode; if(!(await workerWire(src))){ if(srcNode!==src) return null; mainWire(); }   // JAM-10: the worker, or the old path
  if(srcNode!==src) return null;   // stopped meanwhile
  /* JAM-5: the browser keeps the tab silent only when it honours the request — then Jam plays it, late by aheadS while ahead */
  const at=k==='tab' && stream.getAudioTracks()[0], st= at && at.getSettings ? at.getSettings() : {}, vt=stream.getVideoTracks()[0], surf= vt && vt.getSettings ? vt.getSettings().displaySurface : null;
  const asked= (navigator.mediaDevices.getSupportedConstraints && navigator.mediaDevices.getSupportedConstraints().suppressLocalAudioPlayback)===true;
  /* only a TAB (a whole screen's sound holds Jam's own output: playing it back would echo) whose browser keeps it silent */
  if(at && surf==='browser' && (st.suppressLocalAudioPlayback===true || (st.suppressLocalAudioPlayback===undefined && asked))){ plays=true; dl=AC.createDelay(1); dl.delayTime.value= ahead ? LISTEN.aheadS : 0; music=AC.createGain(); music.gain.value=musicVol;
    duckG=AC.createGain(); duckG.gain.value= ducked ? 0 : 1; srcNode.connect(dl); dl.connect(music); music.connect(duckG); duckG.connect(AC.destination); }
  kind=k; hearReset(S); unlag(); beatWire();
  if(!stream.getAudioTracks().some(t=>t.readyState==='live')){ listenStop(); return null; }   // it ended while the hearing was being wired
  tell({ start:true }); return null;
}
export function listenStop(quiet){
  clearInterval(timer); timer=0; workerDown(); const r=rhythm; rhythm=false; beatWire(); rhythm=r;
  try{ if(srcNode) srcNode.disconnect(); if(an) an.disconnect(); if(sink) sink.disconnect(); if(dl) dl.disconnect(); if(music) music.disconnect(); if(duckG) duckG.disconnect(); }catch(e){}
  if(stream) for(const t of stream.getTracks()) t.stop();
  stream=null; srcNode=null; an=null; sink=null; dl=null; music=null; duckG=null; plays=false; unlag(); level=-120; const was=kind; kind='off';
  if(!quiet && was!=='off') tell({ stop:true });
}
/* probe only: one step on a given spectrum (dB), as if the analyser had it — the rows drive the same path without a microphone (the source reads 'feed') */
export function listenFeedDbg(db, dt=0.1, own=false){ if(kind==='off'){ kind='feed'; tell({ start:true }); } const fr=frameOf(db, AC.sampleRate, aRef, HEAR), ev=hearStep(S, fr, dt, { own, lock }, HEAR); heard(ev); return ev; }
export const listenResetDbg=()=>{ hearReset(S); unlag(); plays=false; if(kind==='feed'){ kind='off'; tell({ stop:true }); } };
/* probe only: as if a tab were played by Jam (no sound): the lag of what is told applies to the feed */
/* probe only: a node standing for a shared tab the browser plays (null: back to nothing) — the clip's mix is checked without a real tab */
export const listenTabDbg=node=>{ if(node){ srcNode=node; kind='tab'; plays=false; } else if(kind==='tab' && !stream){ srcNode=null; kind='off'; } };
export const listenPlaysDbg=v=>{ plays=!!v; if(!plays) unlag(); return listenLagS(); };   // the probe's «source» ('feed') ends with it
