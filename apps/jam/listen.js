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
   beats are told on the SCHEDULE timeline (the audio context's clock, where a note scheduled at T is heard T + outputLatency later). */
import { AC } from '../../core/audio.js';
import { aRef } from '../../core/state.js';
import { HEAR, frameOf, hearNew, hearStep, hearTuned, hearReset } from './pure/hear.js';
import { BEAT, fluxOf, beatNew, beatStep, beatReset, nextBeat, beatBpm } from './pure/beat.js';

export const LISTEN=Object.freeze({ fft:16384, stepMs:100, levelFloorDb:-90, aheadS:0.4, leadS:0.3, fadeS:0.04, beatFft:1024, beatMs:10, micInS:0.01 });
let stream=null, srcNode=null, an=null, sink=null, buf=null, timer=0, last=0, kind='off', S=hearNew(), level=-120, err=null;
let ahead=true, musicVol=0.8, plays=false, dl=null, music=null, duckG=null, ducked=false, clipMusic=true;   // JAM-5: the tab played by Jam; JAM-9: its duck, clips
const lagT=new Set();
let rhythm=false, anB=null, bufB=null, prevB=null, timerB=0;
const SB=beatNew(BEAT);
let ownNow=()=>false, lock=false;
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
export function setListenRhythm(on){ rhythm=!!on; beatWire(); }
function beatWire(){ const want= rhythm && !!srcNode;
  if(want && !anB){ anB=AC.createAnalyser(); anB.fftSize=LISTEN.beatFft; anB.smoothingTimeConstant=0; srcNode.connect(anB); anB.connect(sink);
    bufB=new Float32Array(anB.frequencyBinCount); prevB=null; beatReset(SB); timerB=setInterval(beatRead, LISTEN.beatMs); }
  else if(!want && anB){ clearInterval(timerB); timerB=0; try{ anB.disconnect(); if(srcNode) srcNode.disconnect(anB); }catch(e){} anB=null; bufB=null; prevB=null; beatReset(SB); } }
function beatRead(){ if(!anB || document.hidden) return; anB.getFloatFrequencyData(bufB);
  const v=fluxOf(bufB, prevB, AC.sampleRate/LISTEN.beatFft, BEAT); prevB= prevB ? (prevB.set(bufB), prevB) : Float32Array.from(bufB); beatStep(SB, AC.currentTime, v); }
/* the shift from the analysis clock to the schedule timeline: a tab Jam plays sounds aheadS later; a microphone heard the music before (its input
   and Jam's output latency); a tab the browser plays sounds as it is read */
const beatShift=()=> plays ? (ahead ? LISTEN.aheadS : 0) : kind==='mic' ? -(LISTEN.micInS+(AC.outputLatency||AC.baseLatency||0)) : 0;
/* the beats around schedule time T: { prev, next, period } or null (no sure beat) */
export function listenBeatAt(T){ if(!rhythm) return null; const sh=beatShift(), n=nextBeat(SB, T-sh); if(n==null) return null; return { next:n+sh, prev:n+sh-SB.period, period:SB.period }; }
export const listenBpm=()=> rhythm ? beatBpm(SB) : 0;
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
export const listenTuned=()=>hearTuned(S);
/* can this browser give a tab's sound? (a phone cannot share a tab; Safari shares no tab audio) */
export const tabAudioOffered=()=>!!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !/^((?!chrome|android|crios|edg).)*safari/i.test(navigator.userAgent);
export const micOffered=()=>!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

function step(){
  if(!an) return; const now=performance.now(), dt=Math.min(0.5, Math.max(0.02, (now-(last||now-LISTEN.stepMs))/1000)); last=now;
  an.getFloatFrequencyData(buf);
  const fr=frameOf(buf, AC.sampleRate, aRef, HEAR); level= fr.top>-200 ? fr.top : -120;
  heard(hearStep(S, fr, dt, { own: kind==='mic' && ownNow(), lock }, HEAR));
}
const RAW={ echoCancellation:false, noiseSuppression:false, autoGainControl:false };
/* start listening to 'mic' or 'tab' (call it from the person's tap: a tab's choice needs one). Resolves to null, or the reason in a word:
   'denied' (no permission), 'noaudio' (a tab shared without its sound), 'none' (nothing offered here), 'failed' */
export async function listenStart(k){
  listenStop(true); err=null;
  try{
    if(k==='mic'){ if(!micOffered()) return (err='none'); stream=await navigator.mediaDevices.getUserMedia({ audio:RAW, video:false }); }
    else if(k==='tab'){ if(!tabAudioOffered()) return (err='none');
      stream=await navigator.mediaDevices.getDisplayMedia({ video:true, audio:{ ...RAW, suppressLocalAudioPlayback:true }, preferCurrentTab:false, selfBrowserSurface:'exclude', systemAudio:'include', surfaceSwitching:'include' });
      for(const v of stream.getVideoTracks()) v.enabled=false;   // the picture is never read; the sound alone is listened to
      if(!stream.getAudioTracks().length){ listenStop(true); return (err='noaudio'); } }
    else return (err='none');
  }catch(e){ stream=null; err= e && (e.name==='NotAllowedError' || e.name==='SecurityError') ? 'denied' : 'failed'; tell({ start:true }); return err; }
  if(AC.state==='suspended'){ try{ await AC.resume(); }catch(e){} }
  srcNode=AC.createMediaStreamSource(stream); an=AC.createAnalyser(); an.fftSize=LISTEN.fft; an.smoothingTimeConstant=0;
  sink=AC.createGain(); sink.gain.value=0;   // keeps the analyser pulled in every browser; silent
  srcNode.connect(an); an.connect(sink); sink.connect(AC.destination);
  /* JAM-5: the browser keeps the tab silent only when it honours the request — then Jam plays it, late by aheadS while ahead */
  const at=k==='tab' && stream.getAudioTracks()[0], st= at && at.getSettings ? at.getSettings() : {}, vt=stream.getVideoTracks()[0], surf= vt && vt.getSettings ? vt.getSettings().displaySurface : null;
  const asked= (navigator.mediaDevices.getSupportedConstraints && navigator.mediaDevices.getSupportedConstraints().suppressLocalAudioPlayback)===true;
  /* only a TAB (a whole screen's sound holds Jam's own output: playing it back would echo) whose browser keeps it silent */
  if(at && surf==='browser' && (st.suppressLocalAudioPlayback===true || (st.suppressLocalAudioPlayback===undefined && asked))){ plays=true; dl=AC.createDelay(1); dl.delayTime.value= ahead ? LISTEN.aheadS : 0; music=AC.createGain(); music.gain.value=musicVol;
    duckG=AC.createGain(); duckG.gain.value= ducked ? 0 : 1; srcNode.connect(dl); dl.connect(music); music.connect(duckG); duckG.connect(AC.destination); }
  buf=new Float32Array(an.frequencyBinCount); kind=k; last=0; hearReset(S); unlag(); beatWire();
  for(const t of stream.getAudioTracks()) t.addEventListener('ended', ()=>{ if(stream) listenStop(); }, { once:true });   // the person stopped sharing in the browser's bar
  timer=setInterval(()=>{ if(!document.hidden) step(); }, LISTEN.stepMs);
  tell({ start:true }); return null;
}
export function listenStop(quiet){
  clearInterval(timer); timer=0; const r=rhythm; rhythm=false; beatWire(); rhythm=r;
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
