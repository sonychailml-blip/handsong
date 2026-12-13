/* JAM-1 — WHAT JAM HEARS: a microphone, or a browser tab's sound (Chrome and Edge on a computer: the person picks the tab and ticks «Share tab
   audio»). The stream goes into an analyser on the app's own audio context and nowhere else — never to the speakers, never recorded, never sent
   (rule #33: the sound is read here, ten times a second, as numbers that stay in memory). A tab's picture, which the browser shares with its
   sound, is switched off at once and never read. The analysis itself is pure (pure/hear.js); this module only feeds it and tells what changed. */
import { AC } from '../../core/audio.js';
import { aRef } from '../../core/state.js';
import { HEAR, frameOf, hearNew, hearStep, hearTuned, hearReset } from './pure/hear.js';

export const LISTEN=Object.freeze({ fft:16384, stepMs:100, levelFloorDb:-90 });
let stream=null, srcNode=null, an=null, sink=null, buf=null, timer=0, last=0, kind='off', S=hearNew(), level=-120, err=null;
let ownNow=()=>false, lock=false;
const subs=[];
export const onHeard=f=>{ subs.push(f); };   // f(ev, state) after every step that changed something (key, chord, tune, mode — JAM-2), and on start / stop
const tell=ev=>{ for(const f of subs){ try{ f(ev, S); }catch(e){ console.warn('[jam] a listener failed', e); } } };   // eslint-disable-line no-console
export const listenKind=()=>kind, listenState=()=>S, listenLevel=()=>level, listenError=()=>err;
export const setListenOwn=f=>{ ownNow= typeof f==='function' ? f : ()=>false; };   // Jam's own notes sounding now (a microphone hears them too)
export const setListenLock=v=>{ lock=!!v; };
export const listenTuned=()=>hearTuned(S);
/* can this browser give a tab's sound? (a phone cannot share a tab; Safari shares no tab audio) */
export const tabAudioOffered=()=>!!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !/^((?!chrome|android|crios|edg).)*safari/i.test(navigator.userAgent);
export const micOffered=()=>!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

function step(){
  if(!an) return; const now=performance.now(), dt=Math.min(0.5, Math.max(0.02, (now-(last||now-LISTEN.stepMs))/1000)); last=now;
  an.getFloatFrequencyData(buf);
  const fr=frameOf(buf, AC.sampleRate, aRef, HEAR); level= fr.top>-200 ? fr.top : -120;
  const ev=hearStep(S, fr, dt, { own: kind==='mic' && ownNow(), lock }, HEAR);
  if(ev.key || ev.chord || ev.tune || ev.mode) tell(ev);
}
const RAW={ echoCancellation:false, noiseSuppression:false, autoGainControl:false };
/* start listening to 'mic' or 'tab' (call it from the person's tap: a tab's choice needs one). Resolves to null, or the reason in a word:
   'denied' (no permission), 'noaudio' (a tab shared without its sound), 'none' (nothing offered here), 'failed' */
export async function listenStart(k){
  listenStop(true); err=null;
  try{
    if(k==='mic'){ if(!micOffered()) return (err='none'); stream=await navigator.mediaDevices.getUserMedia({ audio:RAW, video:false }); }
    else if(k==='tab'){ if(!tabAudioOffered()) return (err='none');
      stream=await navigator.mediaDevices.getDisplayMedia({ video:true, audio:{ ...RAW, suppressLocalAudioPlayback:false }, preferCurrentTab:false, selfBrowserSurface:'exclude', systemAudio:'include', surfaceSwitching:'include' });
      for(const v of stream.getVideoTracks()) v.enabled=false;   // the picture is never read; the sound alone is listened to
      if(!stream.getAudioTracks().length){ listenStop(true); return (err='noaudio'); } }
    else return (err='none');
  }catch(e){ stream=null; err= e && (e.name==='NotAllowedError' || e.name==='SecurityError') ? 'denied' : 'failed'; tell({ start:true }); return err; }
  if(AC.state==='suspended'){ try{ await AC.resume(); }catch(e){} }
  srcNode=AC.createMediaStreamSource(stream); an=AC.createAnalyser(); an.fftSize=LISTEN.fft; an.smoothingTimeConstant=0;
  sink=AC.createGain(); sink.gain.value=0;   // keeps the analyser pulled in every browser; silent
  srcNode.connect(an); an.connect(sink); sink.connect(AC.destination);
  buf=new Float32Array(an.frequencyBinCount); kind=k; last=0; hearReset(S);
  for(const t of stream.getAudioTracks()) t.addEventListener('ended', ()=>{ if(stream) listenStop(); }, { once:true });   // the person stopped sharing in the browser's bar
  timer=setInterval(()=>{ if(!document.hidden) step(); }, LISTEN.stepMs);
  tell({ start:true }); return null;
}
export function listenStop(quiet){
  clearInterval(timer); timer=0;
  try{ if(srcNode) srcNode.disconnect(); if(an) an.disconnect(); if(sink) sink.disconnect(); }catch(e){}
  if(stream) for(const t of stream.getTracks()) t.stop();
  stream=null; srcNode=null; an=null; sink=null; level=-120; const was=kind; kind='off';
  if(!quiet && was!=='off') tell({ stop:true });
}
/* probe only: one step on a given spectrum (dB), as if the analyser had it — the rows drive the same path without a microphone (the source reads 'feed') */
export function listenFeedDbg(db, dt=0.1, own=false){ if(kind==='off'){ kind='feed'; tell({ start:true }); } const fr=frameOf(db, AC.sampleRate, aRef, HEAR), ev=hearStep(S, fr, dt, { own, lock }, HEAR); if(ev.key || ev.chord || ev.tune || ev.mode) tell(ev); return ev; }
export const listenResetDbg=()=>{ hearReset(S); if(kind==='feed'){ kind='off'; tell({ stop:true }); } };   // the probe's «source» ('feed') ends with it
