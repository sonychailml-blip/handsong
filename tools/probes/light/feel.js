/* LIGHT-13 row «LIGHT rings, pinch, pads, scales»: (1) the pinch distances: a right hand whose ring finger stands 0.26 and little finger 0.28
   from the thumb (in Full's palm units) sounds both — CONTROL with core's distances (setLightCoreLaws) neither sounds; (2) the rings: a ring and an
   outer ring at EVERY sounding finger — three fingers draw six rings, one finger two (LIGHT-27/28: the effects hand too, in its effects' colours; two fingers drive both effects, CONTROL one finger one); 13b: released,
   they melt (still drawn 100 ms later, gone after RING_FADE_MS); the outer ring grows with the reverb; (3) the profile's reverb tail 0.85 and tone
   0.79; Light's three pads release within 0.7 s (CONTROL: core's own records still release over 2.5–2.8 s — Full unchanged); the profile offers 19
   scales, harmonic and melodic major among them, none of the twelve dropped. (4) LIGHT-14: the canvas is drawn only when something is new — over
   1.2 s of the running page, draws ≤ processed frames + 2 and at least one while frames come; CONTROL: the old way (lightDrawAlwaysDbg) draws
   at every screen frame, exactly. (5) LIGHT-15, the hold: a finger pinched after the hand moved takes the note of the hand's NEW rectangle / row,
   the held finger keeps its note, in both fields; CONTROL: core's frozen hold (setLightCoreLaws) gives the first place again. Everything is put back. */
import * as ST from '../../../core/state.js';
import { CAM_MARGIN } from '../../../core/config.js';
import { leadAllOff } from '../../../core/audio.js';
import { ctx } from '../../../core/vision.js';
import { pose } from '../../../core/gestures/pose.js';
import { pinchRatios } from '../../../core/gestures/features.js';
import { fxParamsOf } from '../../../core/gestures/fxhand.js';
import { rectLayout } from '../../../core/scales.js';
import { profileOf } from '../../../core/profile.js';
import { lightHandsProbe, lightProcessHandsProbe, lightHandsView, lightHandsReset, setLightCoreLaws, LIGHT_PINCH } from '../../../apps/light/gestures.js';
import { setHand } from '../../../apps/light/controls.js';
import { lightDrawFrame, lightDrawClockDbg, RING_FADE_MS } from '../../../apps/light/draw.js';
import { LIGHT_RECORDS } from '../../../apps/light/timbres.js';
import { lightBootDbg, lightDrawAlwaysDbg } from '../../../apps/light/boot.js';   // LIGHT-14

const W=1000, H=600, FPS=30;
export async function checkLightFeel(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], keep={ hand:{ ...ST.handFn.ld }, vr:ST.viewRect };
  const run=gaps=>{ const clk={ t:20000, W, H }; lightHandsReset(); lightHandsProbe(clk); let v=[];
    try{ for(let i=0;i<12;i++){ clk.t+=1000/FPS; lightProcessHandsProbe({ landmarks:[pose({ x:0.6, y:0.5, s:0.2, gaps })], handednesses:[[{ categoryName:'Right' }]] }); } v=lightHandsView(); }
    finally { lightHandsProbe(null); leadAllOff(); } return v; };
  const sounding=v=>{ const h=v.find(x=>x.key==='Right'); return h && h.pinch ? Object.keys(h.fing||{}).map(Number).sort() : []; };
  const draw=v=>{ const rr=[]; const arc=ctx.arc; ctx.arc=function(x,y,r,...a){ if(r>=16) rr.push(r); return arc.call(this,x,y,r,...a); };
    try{ lightDrawFrame(null, v, x=>x*W, y=>y*H); } finally { ctx.arc=arc; } return rr; };
  let T=50000; const ringsOf=v=>{ T=50000; lightDrawClockDbg(()=>T); return draw(v).length; };
  try{
    ST.setViewRect({ ax0:CAM_MARGIN, ax1:1-CAM_MARGIN, ay0:CAM_MARGIN, ay1:1-CAM_MARGIN });
    setHand('R','note'); setHand('L','fx');
    /* (1) */
    /* the pose's own ratios (pinchRatios, as the machine reads them — the synthetic hand is not exactly isotropic): each finger must lie between
       core's 0.20 and Light's distance, else the test pose itself is wrong */
    const G=[1,1,0.25,0.255], rr=pinchRatios(pose({ x:0.6, y:0.5, s:0.2, gaps:G })), rat=[16,20].map(t=>rr[t]);
    if(!(rat[0]>0.2 && rat[0]<LIGHT_PINCH.on[2] && rat[1]>0.2 && rat[1]<LIGHT_PINCH.on[3])) miss(`the test pose is out of the window: ring ${rat[0].toFixed(3)}, little ${rat[1].toFixed(3)}`);
    const touched=v=>{ const h=v.find(x=>x.key==='Right'); return h ? [...(h.touch||[])].sort() : []; };   // touching, whether or not the field gives the finger a note (k < 4 leaves the little finger idle)
    const wide=touched(run(G)); setLightCoreLaws(true); const core=touched(run(G)); setLightCoreLaws(false);
    notes.push(`ring ${rat[0].toFixed(3)} + little ${rat[1].toFixed(3)}: Light touches [${wide}], core's distances [${core}] (Light's: on ${LIGHT_PINCH.on.join('/')})`);
    if(JSON.stringify(wide)!=='[2,3]') miss(`Light's distances: the ring and little fingers touch [${wide}], not [2,3]`);
    if(core.length) miss(`CONTROL: core's distances still touch [${core}]`);
    /* (2) */
    const three=run([0,0.05,0.05,1]), one=run([0,1,1,1]), r3=ringsOf(three), r1=ringsOf(one);
    notes.push(`rings: three fingers ${r3}, one finger ${r1}`);
    if(sounding(three).length!==3 || r3!==6) miss(`three sounding fingers drew ${r3} rings (sounding [${sounding(three)}]), not 6`);
    if(r1!==2) miss(`one sounding finger drew ${r1} rings, not 2`);
    /* LIGHT-27 (the founder): an effects-hand pinch draws the same two rings, in its effect's bar colour, the outer one growing with the value */
    setHand('R','fx'); const fxv=run([0,1,1,1]); setHand('R','note');
    const cols=v=>{ const out=[]; const arc=ctx.arc; ctx.arc=function(x,y,r,...a){ if(r>=16) out.push(String(ctx.strokeStyle).toLowerCase()); return arc.call(this,x,y,r,...a); };
      try{ lightDrawClockDbg(()=>50000); lightDrawFrame(null, v, x=>x*W, y=>y*H); } finally { ctx.arc=arc; } return out; };
    const fxh=fxv.find(h=>h.key==='Right'), want=getComputedStyle(document.documentElement).getPropertyValue('--light-fx1').trim().toLowerCase(), fc=cols(fxv), pc=cols(one);
    notes.push(`effects pinch (finger ${fxh && fxh.finger}): ${fc.length} rings ${[...new Set(fc)]}; playing ${[...new Set(pc)]}`);
    if(fc.length!==2) miss(`an effects-hand pinch drew ${fc.length} rings, not 2`);
    if(!fc.length || fc.some(c=>c!==want)) miss(`the effects rings are ${[...new Set(fc)]}, not the index bar's colour ${want}`);
    if(pc.some(c=>c===want)) miss(`CONTROL: the playing hand's rings took the effect colour`);
    const fo=a=>{ lightDrawClockDbg(()=>50000); return Math.max(...draw(fxv.map(h=>({ ...h, amt:a, amts:null })))); }, f0=fo(0), f1=fo(1);
    notes.push(`effects outer ring: 0 → ${f0.toFixed(1)} px, full → ${f1.toFixed(1)}`);
    if(!(f1>=f0+15)) miss(`the effects outer ring does not grow with the value (${f0} → ${f1})`);
    /* LIGHT-28 (the founder): two fingers on the thumb drive BOTH their effects (index + middle: delay and vibrato rise as the hand rises; tremolo and
       brightness stay) and draw both rings in their colours — CONTROL: one finger moves only its own effect. Every value is put back. */
    { const ck=ST.chainKeyOf('ld'), drv=f=>{ const e=ST.fxChainOf(ck).find(x=>x.params.some(q=>q.mode==='drive' && q.hand==='fx' && q.finger===f)); const i=e.params.findIndex(q=>q.mode==='drive' && q.hand==='fx' && q.finger===f); return fxParamsOf(ck, e.fxId)[i]; };
      const ps=[0,1,2,3].map(drv), was=ps.map(q=>q.get());
      const lift=gaps=>{ ps.forEach(q=>q.set(0.3)); const clk={ t:20000, W, H }; lightHandsReset(); lightHandsProbe(clk); let v=[];
        try{ for(let i=0;i<24;i++){ clk.t+=1000/FPS; lightProcessHandsProbe({ landmarks:[pose({ x:0.6, y:0.6-(i<6 ? 0 : (i-6)*0.01), s:0.2, gaps })], handednesses:[[{ categoryName:'Right' }]] }); } v=lightHandsView(); }
        finally { lightHandsProbe(null); leadAllOff(); } return { v, after:ps.map(q=>+q.get().toFixed(3)) }; };
      try{ setHand('R','fx'); const two=lift([0,0.05,1,1]), solo=lift([0,1,1,1]); setHand('R','note');
        const h2=two.v.find(h=>h.key==='Right'), c2=cols(two.v);
        notes.push(`two effects fingers ${JSON.stringify(h2 && h2.fxf)}: values ${two.after} (from 0.3), rings ${c2.length} ${[...new Set(c2)]}; one finger: ${solo.after}`);
        if(!(h2 && JSON.stringify(h2.fxf)==='[0,1]')) miss(`two touching fingers read as ${JSON.stringify(h2 && h2.fxf)}, not [0,1]`);
        if(!(two.after[0]>0.35 && two.after[1]>0.35)) miss(`two fingers: delay ${two.after[0]}, vibrato ${two.after[1]} — not both raised`);
        if(two.after[2]!==0.3 || two.after[3]!==0.3) miss(`two fingers moved the others: tremolo ${two.after[2]}, brightness ${two.after[3]}`);
        if(c2.length!==4 || new Set(c2).size!==2) miss(`two fingers drew ${c2.length} rings in ${new Set(c2).size} colours, not 4 in 2`);
        if(!(solo.after[0]>0.35) || solo.after[1]!==0.3) miss(`CONTROL: one finger moved delay ${solo.after[0]}, vibrato ${solo.after[1]}`); }
      finally { setHand('R','note'); ps.forEach((q,i)=>q.set(was[i])); } }
    /* 13b: the melt and the reverb */
    T=50000; lightDrawClockDbg(()=>T); draw(three); T+=100; const m1=draw([]).length; T+=RING_FADE_MS; const m2=draw([]).length;
    notes.push(`released: ${m1} melting arcs after 100 ms, ${m2} after ${RING_FADE_MS + 100} ms`);
    if(m1!==6 || m2!==0) miss(`the melt: ${m1} arcs after 100 ms (want 6), ${m2} after ${RING_FADE_MS+100} ms (want 0)`);
    const outer=v=>{ lightDrawClockDbg(()=>50000); const rr=draw(v); return Math.max(...rr); }, dry=one.map(h=>({ ...h, rev:0 })), wet=one.map(h=>({ ...h, rev:1 }));
    const o0=outer(dry), o1=outer(wet); notes.push(`outer ring: dry ${o0.toFixed(1)} px, full reverb ${o1.toFixed(1)}`);
    if(!(o1>=o0+15)) miss(`the outer ring does not grow with the reverb (${o0} → ${o1})`);
    lightDrawClockDbg(null);
    /* (3) */
    const P=profileOf('profile.light'), rv=(P.chain||[]).find(e=>e.fxId==='reverb'), pa=rv ? rv.params : [];
    if(!pa[0] || pa[0].v01!==0.85 || !pa[1] || pa[1].v01!==0.79) miss(`the reverb: tail ${pa[0]&&pa[0].v01}, tone ${pa[1]&&pa[1].v01}`);
    const pads=LIGHT_RECORDS.filter(r=>/^light\/pad-/.test(r.id)), long=pads.filter(r=>!(r.env.rel<=0.7));
    if(pads.length!==3 || long.length) miss(`Light's pads: ${pads.length}, long releases ${long.map(r=>r.id+' '+r.env.rel).join(', ')}`);
    const coreRel={}; for(const id of ['solo.warm-pad','solo.glass-pad','solo.breath-pad']){ const r=await fetch(new URL(`../../../core/data/timbres/${id}.json`, import.meta.url)).then(x=>x.json()); coreRel[id]=r.env.rel; }
    if(Object.values(coreRel).some(v=>!(v>=2.5))) miss('CONTROL: the core pads changed: '+JSON.stringify(coreRel)); else notes.push('CONTROL: the core pads still release '+Object.values(coreRel).join(' / ')+' s');
    const gone=['octatonic-wh','octatonic-hw','messiaen-3','enigmatic','prometheus','egyptian','hungarian-penta','scriabin-penta','major-blues','lydian-penta','dorian-hexa','mixolydian-hexa'];
    if(P.moods.length!==19 || gone.some(g=>P.moods.includes(g)) || !P.moods.includes('harmonic-major') || !P.moods.includes('melodic-major')) miss(`the scales: ${P.moods.length}, ${P.moods.join(' ')}`);
    /* (4) */
    const span=async ms=>{ const a=lightBootDbg(); await new Promise(r=>setTimeout(r, ms)); const b=lightBootDbg(); return { tk:b.ticks-a.ticks, fr:b.frames-a.frames, dr:b.draws-a.draws, on:b.started }; };
    const d=await span(1200);
    if(!d.on || d.tk<5) notes.push(`draws: not checked — ${d.on ? 'no screen frames (tab hidden)' : 'not started'}`);
    else {
      notes.push(`draws: ${d.dr} in ${d.tk} screen frames, ${d.fr} processed camera frames`);
      if(d.fr>0 && d.dr===0) miss(`camera frames came (${d.fr}) but nothing was drawn — the picture froze`);
      if(d.dr>d.fr+2) miss(`${d.dr} draws for ${d.fr} processed frames: drawn without anything new`);
      lightDrawAlwaysDbg(true); let c; try{ c=await span(600); } finally { lightDrawAlwaysDbg(false); }
      if(c.dr!==c.tk) miss(`CONTROL: the old way drew ${c.dr} of ${c.tk} screen frames`); else notes.push(`CONTROL: the old way ${c.dr} of ${c.tk}`);
    }
    /* (5) LIGHT-15 */
    const holdRun=()=>{ const clk={ t:30000, W, H }, P=(y,gaps)=>({ landmarks:[pose({ x:0.6, y, s:0.2, gaps })], handednesses:[[{ categoryName:'Right' }]] }), go=r=>{ clk.t+=1000/FPS; lightProcessHandsProbe(r); };
      lightHandsReset(); lightHandsProbe(clk); let first=null, v=[];
      try{ for(let i=0;i<6;i++) go(P(0.75,[0.05,1,1,1])); first={ ...(lightHandsView().find(x=>x.key==='Right')||{}).fing };
        for(let i=1;i<=10;i++) go(P(0.75-0.05*i,[0.05,1,1,1]));
        for(let i=0;i<6;i++) go(P(0.25,[0.05,0.05,1,1])); v=lightHandsView(); }
      finally { lightHandsProbe(null); leadAllOff(); }
      const h=v.find(x=>x.key==='Right'); return { a:first[0], b:h && h.fing[0], c:h && h.fing[1] }; };
    const kHold={ fn:ST.handFn.ld.R, rp:ST.rectPref, vm:ST.voiceMode.ld };
    try{ setHand('R','hold'); ST.setVoiceMode('ld','poly');
      if(ST.pinchFingers<2) miss('the hold test needs several fingers (pinchFingers '+ST.pinchFingers+')');
      for(const field of ['rect','rows']){ ST.setRectPref(field); const k=field==='rect' ? rectLayout().k : 1, place=n=> n ? (field==='rect' ? Math.floor(n.slot/k) : n.deg) : null;
        const L=holdRun(); setLightCoreLaws(true); const C=holdRun(); setLightCoreLaws(false);
        notes.push(`hold (${field}): held ${place(L.a)}→${place(L.b)}, new finger ${place(L.c)}; core's hold ${place(C.c)}`);
        if(!L.a || !L.b || !L.c) miss(`hold (${field}): the fingers did not sound (${JSON.stringify(L)})`);
        else { if(place(L.b)!==place(L.a) || L.b.slot!==L.a.slot || L.b.deg!==L.a.deg) miss(`hold (${field}): the held note moved with the hand`);
          if(place(L.c)===place(L.a)) miss(`hold (${field}): the finger pinched later took the first place again (${place(L.c)}), not the hand's new one`); }
        if(!C.c || place(C.c)!==place(C.a)) miss(`CONTROL hold (${field}): core's frozen hold did not keep the first place (${place(C.a)} → ${place(C.c)})`); }
    } finally { setHand('R', kHold.fn); ST.setRectPref(kHold.rp); ST.setVoiceMode('ld', kHold.vm); }
  } finally { lightHandsReset(); setLightCoreLaws(false); setHand('L', keep.hand.L); setHand('R', keep.hand.R); ST.setViewRect(keep.vr); }
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
