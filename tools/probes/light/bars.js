/* LIGHT-3 row «LIGHT bars and one axis»: the four effect bars (DLY VIB TRM BRT, one per finger, in the chain's order) and REV exist and rest hidden
   with no hand in view; ONE axis per effect in the live chain (the founder, as in Night): at most one driven value per effect, an effects finger
   only on y, the playing hand only Volume (x) and reverb (z) — CONTROL: Full's three-axis reverb is refused; the laws: the side changes only past
   40 % / 60 % (CONTROL: inside the band it stays), a set shows for exactly its hold after the last activity (CONTROL: at the hold it is hidden). */
import { fxChainOf, chainKeyOf } from '../../../core/state.js';
import { profileOf } from '../../../core/profile.js';
import { litFingers } from '../../../apps/light/draw.js';
import { FX_BARS, BAR_FX_MS, BAR_REV_MS, sideOf, shownAt, lightShellDbg, drivenIndex, lightShellFrameDbg } from '../../../apps/light/shell.js';

export async function checkLightBars(){
  const diffs=[], miss=s=>diffs.push(s);
  const chain=profileOf('profile.light').chain, byFinger=[0,1,2,3].map(f=>(chain.find(e=>e.params[0].hand==='fx' && e.params[0].finger===f)||{}).fxId);
  if(JSON.stringify(FX_BARS.map(b=>b[0]))!==JSON.stringify(byFinger)) miss('the bars '+FX_BARS.map(b=>b[0])+' ≠ the chain\'s fingers '+byFinger);
  const oneAxis=c=>{ const bad=[]; for(const e of c){ const dr=e.params.filter(q=>q.mode==='drive');
      if(dr.length>1) bad.push(`${e.fxId}: ${dr.length} driven values (${dr.map(q=>q.hand+':'+q.axis).join(', ')})`);
      for(const q of dr) if(q.hand==='fx' ? q.axis!=='y' : !((e.fxId==='vol' && q.axis==='x') || (e.fxId==='reverb' && q.axis==='z'))) bad.push(`${e.fxId}: ${q.hand} on ${q.axis}`); }
    return bad; };
  oneAxis(fxChainOf(chainKeyOf('ld'))).forEach(s=>miss('more than one axis: '+s));
  /* LIGHT-3b: the depth drives the reverb's MIX (its third parameter); the REV bar shows that value */
  if(drivenIndex('reverb')!==2) miss('the reverb\'s driven value is parameter '+drivenIndex('reverb')+', not the mix (2)');
  const fullDefault=[{ fxId:'vol', params:[{ mode:'drive', hand:'play', axis:'x' }] }, { fxId:'reverb', params:['y','x','z'].map(axis=>({ mode:'drive', hand:'fx', finger:0, axis })) }];
  if(!oneAxis(fullDefault).length) miss('CONTROL: Full\'s three-axis reverb passed the one-axis check');
  /* LIGHT-3c (the founder): EVERY sounding finger lights, not only the first pinched; the effects hand lights its pinching finger; no pinch, none */
  { const ids=s=>[...s].sort().join(); const two=litFingers({ pinch:true, play:true, fing:{ 0:{}, 2:{} }, finger:0 }), fx=litFingers({ pinch:true, play:false, finger:1 }), off=litFingers({ pinch:false, play:true, fing:{ 0:{} }, finger:0 });
    if(ids(two)!=='0,2') miss('two sounding fingers light as «'+ids(two)+'», not «0,2»'); if(ids(fx)!=='1') miss('the effects hand lights «'+ids(fx)+'»'); if(off.size) miss('a hand without a pinch lights fingers'); }
  /* LIGHT-6c: both hands playing → two REV bars at their own sides; one playing hand + the effects hand → one REV (CONTROL) */
  { const t=performance.now()-20000, W=innerWidth;   // times in the past: the real frames after this see the holds long over
    lightShellFrameDbg(t, [{ key:'Left', play:true, pinch:true, x:W*0.2 }, { key:'Right', play:true, pinch:true, x:W*0.8 }]); const two=lightShellDbg();
    if(!two.rev.on || !two.rev2.on || two.rev.side===two.rev2.side) miss('two playing hands: the REV bars '+JSON.stringify({ r:two.rev, r2:two.rev2 }));
    lightShellFrameDbg(t+5000, [{ key:'Left', play:false, pinch:false, x:W*0.2 }, { key:'Right', play:true, pinch:true, x:W*0.8 }]); const one=lightShellDbg();
    if(one.rev2.on) miss('CONTROL: one playing hand shows a second REV bar');
    /* LIGHT-27 (the founder): the index finger's bar stands on the side the effects hand's index knuckle is seen; set only without a pinch and
       past a margin (CONTROLS: a pinching hand and a hand inside the margin flip nothing); laid out so — DLY right of BRT when reversed */
    const fxAt=(dt, pinch, across)=>{ lightShellFrameDbg(t+dt, [{ key:'Left', play:false, pinch, x:W*0.2, across }, { key:'Right', play:true, pinch:false, x:W*0.8 }]); return lightShellDbg().fx.rev; };
    const order=()=>{ const F=document.getElementById('lightFxBars'), x=id=>F.querySelector(`[data-bar="${id}"]`).getBoundingClientRect().left; return x('dly')>x('bright') ? 'DLY right' : 'DLY left'; };
    const r1=fxAt(6000, false, W*0.3), o1=order(), r2=fxAt(6100, false, -W*0.3), o2=order(), r3=fxAt(6200, true, W*0.3), r4=fxAt(6300, false, W*0.001), r5=fxAt(6400, false, W*0.3);
    if(!(r1 && o1==='DLY right')) miss(`index knuckle right: reversed ${r1}, ${o1}`);
    if(!(r2===false && o2==='DLY left')) miss(`index knuckle left: reversed ${r2}, ${o2}`);
    if(r3!==false) miss('CONTROL: a pinching effects hand flipped the bars');
    if(r4!==false) miss('CONTROL: a hand inside the margin flipped the bars');
    if(!r5) miss('the bars did not return to «index on the right»'); }
  await new Promise(r=>setTimeout(r, 2*BAR_FX_MS));   // no hand in view (the fake camera): both sets rest hidden
  const D=lightShellDbg(); if(!D.running) miss('the bars are not fed by the frame loop'); if(D.fx.on || D.rev.on) miss('a set shows with no hand: '+JSON.stringify(D));
  if(sideOf('right', 300, 1000)!=='left' || sideOf('left', 700, 1000)!=='right') miss('the side law does not switch past 40 % / 60 %');
  if(sideOf('left', 500, 1000)!=='left' || sideOf('right', 450, 1000)!=='right') miss('CONTROL: inside the band the side moved');
  if(!shownAt(0, BAR_FX_MS-1, BAR_FX_MS) || shownAt(0, BAR_FX_MS, BAR_FX_MS)) miss('the effects hold is not exactly '+BAR_FX_MS+' ms');
  if(!shownAt(0, BAR_REV_MS-1, BAR_REV_MS) || shownAt(0, BAR_REV_MS+1, BAR_REV_MS)) miss('CONTROL: the reverb hold is not exactly '+BAR_REV_MS+' ms');
  return { pass:!diffs.length, diffs };
}
