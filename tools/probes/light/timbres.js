/* LIGHT-11 row «LIGHT timbres»: (1) fourteen timbres to pick, Light's six own records installed for the session (pack ids «light/…», none
   refused by core's bounds); (2) every timbre and group named in the eight languages; (3) the sound sheet: one grouped list of 14 when one hand
   plays, two columns of 14 when both do; (4) a timbre per hand — with both hands playing, the left hand's notes carry the left timbre and the right
   hand's the right one (CONTROL: without the per-hand door both carry the live solo timbre); (5) a bass takes the hand an octave lower and leaving
   it gives the octave back; a hand whose octave the person moved keeps it. Everything is put back at the end. */
import * as ST from '../../../core/state.js';
import { CAM_MARGIN } from '../../../core/config.js';
import { timbreIdx, leadAllOff, leadHold, setFreshLevel, setStrikeRamp, AC, leanInfo } from '../../../core/audio.js';
import { volAmp } from '../../../core/config.js';
import { lang, setLang } from '../../../core/i18n.js';
import { pose } from '../../../core/gestures/pose.js';
import { LIGHT_RECORDS, LIGHT_GROUPS, lightTimbresInstall, lightTimbresAvailable, timbreName, timbreGroupName, timbreEntry } from '../../../apps/light/timbres.js';
import { setTimbre, lightTimbreOf, setHand, lightControlsOpenDbg } from '../../../apps/light/controls.js';
import { lightHandsProbe, lightProcessHandsProbe, lightOctShift, setLightOctShift, setLightInstOf } from '../../../apps/light/gestures.js';
import { lightNoteTapSet, lightNoteOn, lightNoteOff } from '../../../apps/light/engine.js';

const LANGS=['en','ru','es','pt','de','fr','it','ka'], W=1000, H=600, FPS=30;
export async function checkLightTimbres(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], keep={ L:lightTimbreOf('L'), R:lightTimbreOf('R'), oL:lightOctShift('L'), oR:lightOctShift('R'), hand:{ ...ST.handFn.ld }, lang, vr:ST.viewRect };
  try{
    /* (1) */
    const refused=lightTimbresInstall(), av=lightTimbresAvailable();
    if(refused.length) miss('refused: '+refused.join('; '));
    if(av.length!==17) miss(`${av.length} timbres to pick, not 17`);   // LIGHT-13: + three pads
    for(const r of LIGHT_RECORDS){ if(!/^light\//.test(r.id)) miss(r.id+': not a «light/» pack id'); if(timbreIdx('ld', r.id)==null) miss(r.id+': not installed'); }
    /* (2) */
    for(const L of LANGS){ setLang(L);
      const un=av.filter(x=>timbreName(x.id)===x.id).map(x=>x.id), ug=LIGHT_GROUPS.filter(g=>timbreGroupName(g)===g); if(un.length || ug.length) miss(`${L}: unnamed ${[...un, ...ug].join(', ')}`); }
    setLang(keep.lang);
    /* (3) */
    const B=()=>document.getElementById('lightSheetBody');
    setHand('L','fx'); setHand('R','note'); lightControlsOpenDbg('timbre');
    if(B().querySelectorAll('.light-item').length!==17 || B().querySelectorAll('.light-hcol').length) miss('one hand playing: not one list of 17');
    setHand('L','note'); lightControlsOpenDbg('timbre');
    if(B().querySelectorAll('.light-hcol').length!==2 || B().querySelectorAll('.light-hcol .light-item').length!==34) miss('both hands playing: not two columns of 17');
    lightControlsOpenDbg(null);
    /* (4) both hands pinch the index finger; the tap sees each note's timbre position */
    setTimbre('light/brass','L'); setTimbre('solo.organ','R');
    ST.setViewRect({ ax0:CAM_MARGIN, ax1:1-CAM_MARGIN, ay0:CAM_MARGIN, ay1:1-CAM_MARGIN });
    const play=()=>{ const seen={}; lightNoteTapSet((k,a)=>{ if(k==='leadOn') seen[a[0].split(':')[1]]=a[1].inst; }); const clk={ t:9000, W, H }; lightHandsProbe(clk);
      try{ for(let i=0;i<20;i++){ clk.t+=1000/FPS; lightProcessHandsProbe({ landmarks:[pose({ x:0.3, y:0.5, s:0.2, gaps:[0,1,1,1] }), pose({ x:0.7, y:0.5, s:0.2, gaps:[0,1,1,1] })], handednesses:[[{ categoryName:'Left' }],[{ categoryName:'Right' }]] }); } }
      finally { lightHandsProbe(null); lightNoteTapSet(null); leadAllOff(); } return seen; };
    const a=play(), iL=timbreIdx('ld','light/brass'), iR=timbreIdx('ld','solo.organ');
    notes.push(`per hand: left ${a.L} (brass ${iL}), right ${a.R} (organ ${iR})`);
    if(a.L!==iL || a.R!==iR) miss(`the hands' notes carry ${a.L} / ${a.R}, not brass ${iL} / organ ${iR}`);
    setLightInstOf(null); const c=play(); if(c.L!==c.R) miss('CONTROL: without the per-hand door the hands still differ'); else notes.push('CONTROL: without the door both carry '+c.L);
    setLightInstOf(h=>timbreIdx('ld', lightTimbreOf(h)));
    /* (5) */
    setLightOctShift('R', 0); setTimbre('light/bass-round','R'); if(lightOctShift('R')!==-1) miss('a bass did not take the hand an octave lower ('+lightOctShift('R')+')');
    setTimbre('solo.organ','R'); if(lightOctShift('R')!==0) miss('leaving the bass did not give the octave back');
    setLightOctShift('R', 1); setTimbre('light/bass-synth','R'); if(lightOctShift('R')!==1) miss('a hand the person moved lost its octave to the bass');
    /* (6) CORE-31, two checks, each with a CONTROL (the old behaviour, setFreshLevel(false), must fail it):
       (a) a fresh note never starts at the last owner's level: the whole pool held (12 voices), one let go, the electric piano (+14 dB) loud on
           it and let go, then a soft strings note — the only free voice: its level must stand at the strings' own value within 30 ms;
       (b) a new note takes a silent voice, not the one just let go: two voices played and left 1.7 s, one note played and let go, the next must
           take another voice (the old order takes the first free one with the bank — the same voice). */
    if(!AC) notes.push('fresh level / silent voice: not checked (no audio)');
    else { const wait=ms=>new Promise(r=>setTimeout(r,ms)), fIdx=timbreIdx('ld','solo.firefly'), sIdx=timbreIdx('ld','light/strings');
      const on=(k,inst,vol,oct)=>lightNoteOn(k, { deg:0, oct:oct??1, vol, fx:null, inst }, null), off=k=>lightNoteOff(k);
      const want=volAmp(0.3)*Math.pow(10, (timbreEntry('light/strings').dB||0)/20);
      const reused=async ()=>{ leadAllOff(); await wait(60); const H=[]; for(let i=0;i<12;i++){ H.push('probe:h'+i); on(H[i], fIdx, 0.02); }
        off('probe:h11'); on('probe:loud', fIdx, 0.95); await wait(60); const x=leadHold['probe:loud']; off('probe:loud');
        on('probe:soft', sIdx, 0.3, 0); const v=leadHold['probe:soft'], before=v.vol.gain.value; await wait(30); const after=v.vol.gain.value;
        off('probe:soft'); for(const k of H) off(k); leadAllOff(); return { before, after, same:v===x }; };
      const silent=async ()=>{ leadAllOff(); await wait(60); on('probe:q1', fIdx, 0.02); on('probe:q2', fIdx, 0.02); await wait(40); off('probe:q1'); off('probe:q2'); await wait(1700);
        on('probe:a', fIdx, 0.02); await wait(40); const va=leadHold['probe:a']; off('probe:a'); on('probe:b', fIdx, 0.02); const vb=leadHold['probe:b']; await wait(20); off('probe:b'); leadAllOff(); return va!==vb; };
      const A=await reused(), B=await silent();
      notes.push(`fresh level: ${A.before.toFixed(2)} → ${A.after.toFixed(3)} in 30 ms (want ${want.toFixed(3)}; the same voice: ${A.same})`, `silent voice taken: ${B}`);
      if(!A.same) miss('fresh level: the soft note did not get the voice just used (the pool was not full)');
      else if(Math.abs(A.after/want-1)>0.15) miss(`a fresh strings note on a reused voice stands at ${A.after.toFixed(3)} after 30 ms, not ${want.toFixed(3)} (the last owner's level)`);
      if(!B) miss('a new note took the voice just let go although a silent one was free');
      setFreshLevel(false); try{ const A0=await reused(), B0=await silent();
        if(A0.same && Math.abs(A0.after/want-1)<=0.25) miss('CONTROL: with the old glide the level is right after 30 ms too — the check proves nothing');
        if(B0) miss('CONTROL: with the old order the next note took another voice too — the check proves nothing');
        notes.push(`CONTROL (old): level ${A0.after.toFixed(3)} after 30 ms, another voice ${B0}`); } finally { setFreshLevel(true); } }
    /* (7) CORE-32: a kalimba strike builds every decay as an end-point ramp — counted against its attacks (linear ramps), so the damping of older
       strikes (CORE-31b, setTargetAtTime, as many as are still ringing) cannot blur the count; (a decay from setTargetAtTime sometimes started at the gain's default 1
       or at 0 when the strike time had already passed: a doubled or a lost note, ~1 in 20). Counted exactly: the AudioParam calls made by one strike
       (CONTROL: setStrikeRamp(false) — the strike uses setTargetAtTime again) */
    if(AC){ const kIdx=timbreIdx('ld','solo.kalimba'), P=AudioParam.prototype, ex0=P.exponentialRampToValueAtTime, lin0=P.linearRampToValueAtTime;
      const count=()=>{ let ex=0, lin=0; P.exponentialRampToValueAtTime=function(...a){ ex++; return ex0.apply(this,a); }; P.linearRampToValueAtTime=function(...a){ lin++; return lin0.apply(this,a); };
        try{ leadAllOff(); lightNoteOn('probe:kal', { deg:0, oct:1, vol:0.5, fx:null, inst:kIdx }, null); } finally { P.exponentialRampToValueAtTime=ex0; P.linearRampToValueAtTime=lin0; lightNoteOff('probe:kal'); leadAllOff(); }
        return { ex, lin }; };
      const on=count(); setStrikeRamp(false); let off; try{ off=count(); } finally { setStrikeRamp(true); }
      notes.push(`kalimba strike: ${on.lin} attacks, ${on.ex} end-point decays (old: ${off.lin} / ${off.ex})`);
      if(on.lin<4 || on.ex<on.lin) miss(`a kalimba strike's ${on.lin} attacks have only ${on.ex} end-point decays (the rest by setTargetAtTime)`);
      if(off.lin<4 || off.ex>0) miss(`CONTROL: the old strike (${off.lin} attacks, ${off.ex} end-point decays) is not told apart — the check proves nothing`);
      /* a guitar pluck: the pulse the string's worklet plucks on must last ≥ 30 ms (a 5-ms pulse was often wholly past when read: the first note
         on a new voice silent, now and then a note lost) — the longest value>0 → 0 pair on one AudioParam during the attack (CONTROL: old 5 ms) */
      const gIdx=timbreIdx('ld','solo.guitar'), sv0=P.setValueAtTime;
      const pulse=()=>{ const seen=new Map(); let best=0; P.setValueAtTime=function(v,t){ const last=seen.get(this); if(last && last.v>0 && v===0) best=Math.max(best, t-last.t); seen.set(this,{ v, t }); return sv0.call(this,v,t); };
        try{ leadAllOff(); lightNoteOn('probe:gtr', { deg:0, oct:1, vol:0.5, fx:null, inst:gIdx }, null); } finally { P.setValueAtTime=sv0; lightNoteOff('probe:gtr'); leadAllOff(); } return best; };
      const pOn=pulse(); setStrikeRamp(false); let pOff; try{ pOff=pulse(); } finally { setStrikeRamp(true); }
      notes.push(`guitar pluck pulse: ${(pOn*1000).toFixed(0)} ms (old ${(pOff*1000).toFixed(0)} ms)`);
      if(pOn<0.03) miss(`the guitar's pluck pulse lasts ${(pOn*1000).toFixed(0)} ms, not ≥ 30`);
      if(pOff>=0.03) miss('CONTROL: the old pluck pulse is as long — the check proves nothing'); }
    /* (8) LIGHT-20: core's park is on in Light (a silent continuous bank leaves the graph; measured: −14 points of CPU idle after trying six sounds) */
    { const li=leanInfo(); notes.push(`park ${li.park ? 'on' : 'OFF'}, ${li.parked} banks parked now`); if(!li.park) miss('the core park is off in Light'); }
  } finally {
    setLang(keep.lang); setHand('L', keep.hand.L); setHand('R', keep.hand.R); setTimbre(keep.L,'L'); setTimbre(keep.R,'R');
    setLightOctShift('L', keep.oL); setLightOctShift('R', keep.oR); ST.setViewRect(keep.vr); lightControlsOpenDbg(null);
  }
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
