/* LIGHT-11 row «LIGHT timbres»: (1) fourteen timbres to pick, Light's six own records installed for the session (pack ids «light/…», none
   refused by core's bounds); (2) every timbre and group named in the eight languages; (3) the sound sheet: one grouped list of 14 when one hand
   plays, two columns of 14 when both do; (4) a timbre per hand — with both hands playing, the left hand's notes carry the left timbre and the right
   hand's the right one (CONTROL: without the per-hand door both carry the live solo timbre); (5) a bass takes the hand an octave lower and leaving
   it gives the octave back; a hand whose octave the person moved keeps it. Everything is put back at the end. */
import * as ST from '../../../core/state.js';
import { CAM_MARGIN } from '../../../core/config.js';
import { timbreIdx, leadAllOff, leadHold, setFreshLevel, AC } from '../../../core/audio.js';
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
    /* (6) CORE-31: a fresh note never starts at the previous owner's level. The electric piano (+14 dB trim) loud, released; a quiet strings note
       right after: the voice it gets must stand at the strings' own level within 15 ms (CONTROL: the old 40-ms glide is still far off then) */
    if(!AC) notes.push('fresh level: not checked (no audio)');
    else { const wait=ms=>new Promise(r=>setTimeout(r,ms)), fIdx=timbreIdx('ld','solo.firefly'), sIdx=timbreIdx('ld','light/strings');
      const want=volAmp(0.3)*Math.pow(10, (timbreEntry('light/strings').dB||0)/20);
      const trial=async ()=>{ leadAllOff(); await wait(60);
        lightNoteOn('probe:loud', { deg:0, oct:1, vol:0.95, fx:null, inst:fIdx }, null); await wait(80); lightNoteOff('probe:loud');
        let best=null;   // the strings note on every free voice in turn would need the pool; instead: retry until the voice it takes starts far from its level
        for(let k=0;k<4 && !best;k++){ lightNoteOn('probe:soft', { deg:0, oct:0, vol:0.3, fx:null, inst:sIdx }, null); const v=leadHold['probe:soft'], before=v ? v.vol.gain.value : NaN;
          await wait(15); const after=v ? v.vol.gain.value : NaN; lightNoteOff('probe:soft');
          if(Math.abs(before/want-1)>1) best={ before, after }; else { lightNoteOn('probe:loud', { deg:0, oct:1, vol:0.95, fx:null, inst:fIdx }, null); await wait(60); lightNoteOff('probe:loud'); } }
        leadAllOff(); return best; };
      const on=await trial();
      if(!on) notes.push('fresh level: not checked (no voice started far from its level in 4 tries)');
      else { const err=Math.abs(on.after/want-1); notes.push(`fresh level: ${on.before.toFixed(2)} → ${on.after.toFixed(3)} in 15 ms (want ${want.toFixed(3)})`);
        if(err>0.15) miss(`a fresh strings note on a reused voice stands at ${on.after.toFixed(3)} after 15 ms, not ${want.toFixed(3)} (it inherited the last owner's level)`);
        setFreshLevel(false); try{ const off=await trial();
          if(off && Math.abs(off.after/want-1)<=0.25) miss('CONTROL: with the old glide the level is right after 15 ms too — the check proves nothing');
          else notes.push(off ? `CONTROL (old glide): ${off.after.toFixed(3)} after 15 ms` : 'CONTROL: not reached'); } finally { setFreshLevel(true); } } }
  } finally {
    setLang(keep.lang); setHand('L', keep.hand.L); setHand('R', keep.hand.R); setTimbre(keep.L,'L'); setTimbre(keep.R,'R');
    setLightOctShift('L', keep.oL); setLightOctShift('R', keep.oR); ST.setViewRect(keep.vr); lightControlsOpenDbg(null);
  }
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
