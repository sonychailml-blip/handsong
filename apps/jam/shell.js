/* LIGHT-3 — LIGHT'S BARS, as in Night but by the founder's rule (LIGHT-1/2): one bar per effect finger — DLY VIB TRM BRT on the effects hand's side,
   shown from the moment an effects pinch starts until BAR_FX_MS after the last change; REV on the playing hand's side while it pinches and BAR_REV_MS
   after. A set's side follows its hand (40 % / 60 % of the width, hysteresis); the effects set never shares the playing hand's side. Labels: three
   English letters. Fed once per screen frame by Light's loop (boot.js onLightFrame) with Light's own hands. LIGHT-27 (the founder): the bars stand
   in the order the effects hand's fingers are seen — the index finger's bar on the side its index knuckle is (row-reversed when it is to the
   right of the little finger's); decided while the hand does not pinch, with a margin, so a gesture never flips them. */
import { chainKeyOf, fxChainOf } from '../../core/state.js';
import { fxParamsOf } from '../../core/gestures/fxhand.js';
import { canvas } from '../../core/vision.js';
import { onLightFrame } from './boot.js';
import { lightChainOfHand } from './gestures.js';

export const BAR_FX_MS=1500, BAR_REV_MS=1000, SIDE_LO=0.4, SIDE_HI=0.6;
export const FX_BARS=Object.freeze([['dly','DLY'],['vib','VIB'],['trm','TRM'],['bright','BRT']]);   // finger 0…3, as data/light.json's chain
const $=id=>document.getElementById(id), SIDE={ play:'right', fx:'left', play2:'left', rev:true }, ACROSS_MIN=0.02;   // rev: index bar on the right (a left hand, palm to the camera)
let fxSeen=-Infinity, revSeen=-Infinity, rev2Seen=-Infinity, lastVals='', ticks=0;

/* the side law: past 40 % / 60 % of the width the side changes; between them it stays */
export function sideOf(prev, x, W){ const f=x/Math.max(1,W); return f<SIDE_LO ? 'left' : f>SIDE_HI ? 'right' : prev; }
/* the visibility law: shown while active and for `hold` ms after the last activity */
export const shownAt=(seen, now, hold)=> now-seen<hold;

/* a bar shows its effect's DRIVEN value (the one its hand moves — for the reverb the mix, its third parameter), from the live chain */
export const drivenIndex=id=>{ const e=fxChainOf(chainKeyOf('ld')).find(x=>x.fxId===id); const i=e ? e.params.findIndex(q=>q.mode==='drive') : -1; return i<0 ? 0 : i; };
const valOf=(id, key=chainKeyOf('ld'))=>{ const p=fxParamsOf(key, id)[drivenIndex(id)]; return p ? Math.max(0, Math.min(1, +p.get()||0)) : 0; };
function place(el, side){ el.classList.toggle('left', side==='left'); el.classList.toggle('right', side!=='left'); }
function fill(bar, v){ bar.querySelector('.light-bar-fill').style.height=(v*100).toFixed(1)+'%'; }

function frame(now, hands){
  ticks++;
  /* LIGHT-6c (the founder): both hands playing notes → two REV bars, each at its own hand's side with its own reverb (the effects set cannot show then) */
  const W=canvas.width||innerWidth, plays=hands.filter(h=>h.play), play=plays.find(h=>!/^Left/.test(h.key)) || plays[0], play2=plays.find(h=>h!==play), fx=hands.find(h=>!h.play), F=$('lightFxBars'), R=$('lightRevBar'), R2=$('lightRevBar2');
  const vals=FX_BARS.map(([id])=>valOf(id)), key=vals.map(v=>v.toFixed(3)).join();
  if((fx && fx.pinch) || (key!==lastVals && lastVals!=='')) fxSeen=now;
  lastVals=key;
  if(play && play.pinch) revSeen=now;
  if(play2 && play2.pinch) rev2Seen=now;
  if(play2) SIDE.play2=sideOf(SIDE.play2, play2.x, W);
  if(play) SIDE.play=sideOf(SIDE.play, play.x, W);
  if(fx){ let s=sideOf(SIDE.fx, fx.x, W); if(play && s===SIDE.play) s= SIDE.play==='left' ? 'right' : 'left'; SIDE.fx=s; }
  if(play && play2 && SIDE.play2===SIDE.play) SIDE.play2= SIDE.play==='left' ? 'right' : 'left';   // two hands: never one edge
  if(fx && !fx.pinch && Math.abs(+fx.across||0)>ACROSS_MIN*W) SIDE.rev= fx.across>0;
  place(R, SIDE.play); place(F, SIDE.fx); place(R2, SIDE.play2); F.classList.toggle('rev', SIDE.rev);
  FX_BARS.forEach(([id],i)=>{ const b=F.querySelector(`[data-bar="${id}"]`); fill(b, vals[i]); b.classList.toggle('act', !!(fx && fx.pinch && (fx.fxf && fx.fxf.length ? fx.fxf.includes(i) : fx.finger===i))); });   // LIGHT-28: every touching finger's bar
  const rb=R.querySelector('.light-bar'); fill(rb, valOf('reverb', play ? lightChainOfHand(play.key) : chainKeyOf('ld')));   // LIGHT-6b: the playing hand's own reverb
  rb.classList.toggle('act', !!(play && play.pinch));   // LIGHT-14: this line had slipped into the comment above (the glow never lit)
  F.classList.toggle('on', shownAt(fxSeen, now, BAR_FX_MS));
  R.classList.toggle('on', shownAt(revSeen, now, BAR_REV_MS));
  { const b=R2.querySelector('.light-bar'); if(play2) fill(b, valOf('reverb', lightChainOfHand(play2.key))); b.classList.toggle('act', !!(play2 && play2.pinch)); R2.classList.toggle('on', !!play2 && shownAt(rev2Seen, now, BAR_REV_MS)); }
}
export function lightShellWire(){ onLightFrame(frame); }
/* probe only: one frame with the given hands */
export const lightShellFrameDbg=(now, hands)=>frame(now, hands);
/* probe only: the effects marked as just used (as a pinch would), so the set shows for its hold */
export const lightShellPokeDbg=()=>{ fxSeen=performance.now(); };
/* probe only: the bars' state */
export const lightShellDbg=()=>{ const F=$('lightFxBars'), R=$('lightRevBar'), h=b=>b.querySelector('.light-bar-fill').style.height;
  return { fx:{ on:F.classList.contains('on'), side:F.classList.contains('left')?'left':'right', rev:F.classList.contains('rev'), bars:Object.fromEntries(FX_BARS.map(([id])=>[id, h(F.querySelector(`[data-bar="${id}"]`))])) },
    rev:{ on:R.classList.contains('on'), side:R.classList.contains('left')?'left':'right', h:h(R.querySelector('.light-bar')) },
    rev2:{ on:$('lightRevBar2').classList.contains('on'), side:$('lightRevBar2').classList.contains('left')?'left':'right' }, running:ticks>0 }; };
