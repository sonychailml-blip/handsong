/* LIGHT-17 — THE PERFORMER, inside Light's own page (loaded by tools/perform/perform.mjs; nothing here ships). A piece (tools/perform/pieces/)
   is notes per hand in beats, plus how each hand plays (note / hold / theremin / effects), the field, the timbres and the curves of volume
   (the hand's horizontal) and reverb (its distance). This module reads Light's own note field (the same functions its hands read), plans
   where each hand must be and when each finger meets the thumb, and answers the hand model's question «which hands are in this camera
   frame?» with those hands (perform.mjs routes MediaPipe's answer here). Light then plays, draws and records exactly as with a person.
   Light's note calls are logged (its probe tap) and compared with the score: every note at its pitch, on time to a frame. */
import { sx, sy, chainKeyOf, rectOctReg, aRef, camFacing } from '../../core/state.js';
import { rectGrid, rectLayout, rectBase, rectNoteAt, IVX, CUR, leadFreqTi, tuningIndexOf, thereminHz, thereminSpan } from '../../core/scales.js';
import { canvas, camLabel } from '../../core/vision.js';
import { calSize, calEndPull, calFarRatio, calFarBase, calCameraKey } from '../../core/pure/handcal.js';
import { lightCalOn } from '../../apps/light/calib.js';
import { REV_NEAR, REV_RANGE } from '../../core/config.js';
import { leadHold } from '../../core/audio.js';
import { pinchRatios } from '../../core/gestures/features.js';
import { fxParamsOf } from '../../core/gestures/fxhand.js';
import { setScale, setKey, setTimbre, setHand, setField, setOct } from '../../apps/light/controls.js';
import { lightOctShift, LIGHT_PINCH, lightHandsView } from '../../apps/light/gestures.js';
import { lightNoteTapSet, lightNoteOn, lightNoteOff } from '../../apps/light/engine.js';
import { timbreIdx } from '../../core/audio.js';
import { lightClipDbg } from '../../apps/light/clip.js';
import { handPoints } from './hand.js';

const TIPS=[8,12,16,20], FX_FINGER={ dly:0, vib:1, trm:2, bri:3 }, FX_ID={ dly:'dly', vib:'vib', trm:'trm', bri:'bright' };
const APP=90, REL=170, ARR=45;   // a finger's approach before its note, its release after; the hand arrives this early before a note
const NOTE_NAMES={ C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
export const midiOf=n=>{ const m=/^([A-G])([#b]?)(-?\d)$/.exec(n); if(!m) throw new Error('note name: '+n); return 12*(+m[3]+1)+NOTE_NAMES[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0); };
const midiOfHz=hz=>69+12*Math.log2(hz/aRef);
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
const W=()=>canvas.width, H=()=>canvas.height;
const lerpCurve=(pts, b, d=0.5)=>{ if(!pts||!pts.length) return d; if(b<=pts[0][0]) return pts[0][1]; for(let i=1;i<pts.length;i++) if(b<=pts[i][0]){ const [b0,v0]=pts[i-1], [b1,v1]=pts[i]; return v0+(v1-v0)*ease((b-b0)/(b1-b0||1)); } return pts[pts.length-1][1]; };

/* ── Light's field, read through its own functions ── */
const hzOf=(deg,oct)=>{ const s=CUR(); return leadFreqTi(tuningIndexOf(deg,s,false), oct, s); };
const bandY=(d,rows)=>(rows-1-d+0.5)*H()/rows;
function slotsOf(side){
  const out=[], sh=lightOctShift(side);
  if(rectGrid()){ const RL=rectLayout(), base=rectBase(rectOctReg('ld'));
    for(let d=RL.regBands; d<RL.bands; d++) for(let f=0;f<RL.k;f++){ const g=(d-RL.regBands)*RL.k+f; if(g>=RL.notes) continue; const n=rectNoteAt(g,base);
      out.push({ midi:midiOfHz(hzOf(n.deg,n.oct+sh)), y:bandY(d,RL.bands), finger:f, band:d, seg:H()/RL.bands, lab:rectNoteAt((d-RL.regBands)*RL.k,base).oct+1 }); } }   // lab: the band's octave number as Light draws it
  else { const rows=IVX().length; for(let d=0;d<rows;d++) for(let f=0;f<4;f++) out.push({ midi:midiOfHz(hzOf(d,f+sh)), y:bandY(d,rows), finger:f, band:d, seg:H()/rows }); }
  return out;
}
/* the theremin: y → pitch is Light's thereminHz; inverted by a table (monotonic) */
function thereminTable(sh=0){ const base=rectGrid() ? rectBase(rectOctReg('ld')) : 0, { spanBot }=thereminSpan(H()), T=[];
  for(let i=0;i<=600;i++){ const y=spanBot*i/600; T.push([midiOfHz(thereminHz(y,H(),base).hz)+12*sh, y]); } T.reverse(); return T; }
const yOfMidi=(T,m)=>{ if(m<=T[0][0]) return T[0][1]; for(let i=1;i<T.length;i++) if(m<=T[i][0]){ const [m0,y0]=T[i-1], [m1,y1]=T[i]; return y0+(y1-y0)*(m-m0)/(m1-m0||1); } return T[T.length-1][1]; };

/* ── a plan per hand: pinch intervals per finger, and the hand's path ── */
const plan={ hands:[], durMs:0, notes:[], warn:[] };
let fxSens=1;
function compile(piece){
  const spb=60000/piece.bpm, lead=(piece.lead??1.2)*1000, T=b=>lead+b*spb, warn=[];
  const fns=piece.setup.hands, both=fns.L!=='fx' && fns.R!=='fx';
  const hands=[], notes=[];
  for(const side of ['L','R']){
    const spec=piece.hands[side]; if(!spec) continue;
    const fn=fns[side], key= side==='L' ? 'Left' : 'Right', iv=[[],[],[],[]], win=[];
    const volX=v=>{ v=Math.max(0,Math.min(1,v)); const w=W(), mid=w/2; if(fn==='fx') return null;
      if(both) return side==='R' ? mid+v*(w-mid) : mid-v*mid; return side==='R' ? v*w : (1-v)*w; };
    if(fn==='note' || fn==='hold'){
      let S=null, epoch=null; let prevY=H()*0.5; const taken=[];
      const groups=new Map(); for(const e of spec.notes){ const k=e[1]; if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(e); }
      const order=[...groups.keys()].sort((a,b)=>a-b), G=[];
      for(const b of order){ const ep=(piece.events||[]).filter(e=>e.beat<=b).length; if(ep!==epoch){ epoch=ep; applyUpTo(b); S=slotsOf(side); }
        const g=groups.get(b), names=g.flatMap(e=>Array.isArray(e[0]) ? e[0] : [e[0]]);
        const cands=names.map(n=>S.filter(s=>Math.abs(s.midi-midiOf(n))<0.05));
        if(cands.some(c=>!c.length)){ warn.push(`${side} beat ${b}: ${names} not on the field`); continue; }
        const bands=[...new Set(cands[0].map(c=>c.band))].filter(d=>cands.every(c=>c.some(s=>s.band===d)));
        if(!bands.length){ warn.push(`${side} beat ${b}: ${names} share no band`); continue; }
        const yOfBand=d=>cands[0].find(s=>s.band===d).y, want=g[0][3]&&g[0][3].band;
        /* a band whose fingers for these notes are all free then (a note found in two bands — the field repeats an octave's top — takes the free finger) */
        const busyAt=(f,a,z)=>taken.some(x=>x.f===f && a<x.z+40 && z>x.a-40), okBand=d=>{ const fs=cands.map(c=>c.find(s=>s.band===d).finger); if(new Set(fs).size<fs.length) return false;
          return g.every(e=>{ const on=T(b), z=on+e[2]*spb; return (Array.isArray(e[0])?e[0]:[e[0]]).every(n=>!busyAt(cands[names.indexOf(n)].find(s=>s.band===d).finger, on, z)); }); };
        const free= fn==='hold' ? bands.filter(okBand) : bands, pool=free.length ? free : bands;   // hold only: a person in note mode re-pinches the same finger, and takes the nearest band
        const d= want!=null && bands.includes(want) ? want : pool.sort((p,q)=>Math.abs(yOfBand(p)-prevY)-Math.abs(yOfBand(q)-prevY))[0];
        const ys=names.map((n,i)=>cands[i].find(s=>s.band===d)); prevY=ys[0].y;
        G.push({ b, g, names, ys, d, y:ys[0].y, fingers:new Set(ys.map(s=>s.finger)) });
        g.forEach(e=>{ for(const n of (Array.isArray(e[0])?e[0]:[e[0]])) taken.push({ f:ys[names.indexOf(n)].finger, a:T(b), z:T(b)+e[2]*spb }); }); }
      G.forEach((c,i)=>{ const nx=G[i+1]; let offMax=0;
        c.g.forEach(e=>{ const o=e[3]||{}, on=T(c.b), dur=e[2]*spb;
          for(const n of (Array.isArray(e[0]) ? e[0] : [e[0]])){ const s=c.ys[c.names.indexOf(n)];
            /* in one band a line is played legato (the next finger lands before this one lifts); a jump to another band leaves the hand time to move */
            const legato= nx && nx.d===c.d && !nx.fingers.has(s.finger) && Math.abs(T(nx.b)-(on+dur))<1;
            const gap= o.gap!=null ? o.gap*spb : legato ? -45 : (nx && nx.d===c.d) ? Math.min(80, dur*0.2) : Math.min(fn==='note' ? 190 : 120, dur*0.25);
            const off=on+dur-gap;
            if(iv[s.finger].some(([a,z])=>on<z+40 && off>a-40)) warn.push(`${side} beat ${c.b}: finger ${s.finger} still busy`);
            iv[s.finger].push([on,off]); notes.push({ side, midi:midiOf(n), on, off, finger:s.finger, octLabel:s.lab }); offMax=Math.max(offMax, off); } });
        win.push({ t0:T(c.b)-ARR, t1: fn==='hold' ? T(c.b)+40 : offMax, y:c.y }); });
      if(fn==='note') for(let i=1;i<win.length;i++) if(win[i].t0<win[i-1].t1 && Math.abs(win[i].y-win[i-1].y)>1) warn.push(`${side}: two bands at once near ${Math.round(win[i].t0)} ms (normal mode moves the held note)`);
    }
    if(fn==='therm'){
      applyUpTo(spec.notes.length ? spec.notes[0][1] : 0); const TT=thereminTable(lightOctShift(side)); let run=null;
      spec.notes.forEach((e,i)=>{ const o=e[3]||{}, on=T(e[1]), dur=e[2]*spb, m=midiOf(e[0]), nx=spec.notes[i+1], slide=o.slide && nx;
        const off= slide ? T(nx[1]) : on+dur-(o.gap!=null ? o.gap*spb : Math.min(110,dur*0.2));
        const glide=(o.glide??Math.min(0.25, e[2]*0.4))*spb, vib=o.vib??0, m1= slide ? midiOf(nx[0]) : m;
        const pitch=t=>{ if(slide && t>off-glide) return m+(m1-m)*ease((t-(off-glide))/glide); return m; };
        const yf=t=>{ let y=yOfMidi(TT,pitch(t)); if(vib>0 && dur>500){ const k=ease((t-on-260)/400); y+=vib*k*Math.sin((t-on)*2*Math.PI*5.2/1000)*H()*0.012; } return y; };
        win.push({ t0:on-ARR, t1:off, y:yf, y0:yOfMidi(TT,m), y1:yOfMidi(TT,m1) });
        if(!run) run=[on, off]; else run[1]=off;
        notes.push({ side, midi:m, on, off, finger:0, glideIn:!!run && run[0]!==on });
        if(!slide){ iv[0].push(run); run=null; } });
    }
    if(fn==='fx'){
      const cur={}; for(const k in FX_ID){ const p=(fxParamsOf(chainKeyOf('ld'),FX_ID[k])||[])[0]; cur[k]=p ? p.get() : 0; }
      const k=dsyDny(), rest=H()*0.62;
      for(const ev of spec.fx||[]){ const ids=Array.isArray(ev.fx) ? ev.fx : [ev.fx];   // LIGHT-28: several fingers at once — `to` is the first one's target, the others move by the same amount
        const on=T(ev.beat), off=on+ev.beats*spb, to=Math.max(0,Math.min(1,ev.to)), dv=to-cur[ids[0]];
        const dy=-(dv*0.7/fxSens)*k; let y0=rest; if(y0+dy<H()*0.14) y0=H()*0.14-dy; if(y0+dy>H()*0.9) y0=H()*0.9-dy; y0=Math.max(H()*0.14,Math.min(H()*0.9,y0));
        win.push({ t0:on-ARR-60, t1:on, y:y0 }); win.push({ t0:on, t1:off, y:t=>y0+dy*ease((t-on)/(off-on)), y0, y1:y0+dy });
        for(const id of ids){ iv[FX_FINGER[id]].push([on, off+30]); const v=cur[id]+dv; if(v<-0.001 || v>1.001) warn.push(`${side} beat ${ev.beat}: ${id} would go to ${v.toFixed(2)}`); cur[id]=Math.max(0,Math.min(1,v)); notes.push({ side, fx:id, to:cur[id], on, off }); } }
    }
    win.sort((a,b)=>a.t0-b.t0);
    const tFirst=win.length ? win[0].t0 : 0, tLast=Math.max(0, ...win.map(w=>w.t1), ...iv.flat().map(x=>x[1]));
    hands.push({ side, key, fn, iv, win, volX, vol:spec.vol, rev:spec.rev, x:spec.x, enter:tFirst-1000, exit:tLast+700, rot:spec.rot ?? 0.14 });
  }
  /* a change between phrases is made as a person makes it: both hands out of the frame (Light shows its menus after 0.7 s without a hand), so
     no note may sound within 1.5 s of it; the hands leave and come back by themselves (handAt) */
  plan.outs=(piece.events||[]).map(e=>T(e.beat));
  for(const te of plan.outs) for(const n of notes) if(n.on<te+1500 && n.off>te-1500) warn.push(`a change at ${Math.round(te)} ms while ${n.side} plays (${Math.round(n.on)}–${Math.round(n.off)} ms): a person needs both hands out of the frame for the menu`);
  plan.hands=hands; plan.notes=notes; plan.warn=warn; plan.spb=spb; plan.lead=lead;
  plan.durMs=Math.max(...notes.map(n=>n.off))+(piece.tail??2.5)*1000;
  return plan;
}
/* the depth law Light uses now: its hand setup's (a near size kept on this device) when there is one, else the plain law */
let CALREC=null;
const dist09=lm=>Math.hypot(lm[0].x-lm[9].x, lm[0].y-lm[9].y);
function sizeFor(v){ if(CALREC){ const r0=1-calEndPull(CALREC.noise), far=calFarRatio(1, calFarBase(CALREC.near)); return { size:calSize, target:CALREC.near*(r0-v*(r0-far)) }; }
  return { size:dist09, target:REV_NEAR-v*REV_RANGE }; }
export const calKey=()=>calCameraKey(camLabel(), camFacing);
/* screen px per unit of the camera's normalized height (the effects hand's travel is read in the camera's units) */
const dsyDny=()=>sy(1,H())-sy(0,H());
const rawX=X=>{ const b=sx(0,W()), a=sx(1,W())-b; return (X-b)/a; }, rawY=Y=>{ const b=sy(0,H()), a=sy(1,H())-b; return (Y-b)/a; };

function yAt(h, t){
  const w=h.win; if(!w.length) return H()*0.6;
  const val=(x,tt)=> typeof x.y==='function' ? x.y(tt) : x.y, v0=x=> typeof x.y==='function' ? x.y0 : x.y, v1=x=> typeof x.y==='function' ? x.y1 : x.y;
  let i=-1; for(let j=0;j<w.length;j++){ if(t>=w[j].t0 && t<=w[j].t1) return val(w[j],t); if(w[j].t0<=t) i=j; }
  if(i<0) return v0(w[0]);                         // before the first: wait there (the entry adds its own rise)
  if(i===w.length-1) return v1(w[i]);
  const a=w[i], b=w[i+1], ya=v1(a), yb=v0(b), gap=b.t0-a.t1, mv=Math.min(gap, Math.max(140, Math.min(520, Math.abs(yb-ya)*1.1))), s=b.t0-mv;
  return t<s ? ya : ya+(yb-ya)*ease((t-s)/mv);
}
function amtAt(iv, t){ let a=0; for(const [on,off] of iv){ if(t>=on && t<off) return 1;
  if(t<on && t>=on-APP) a=Math.max(a, 0.6*ease((t-(on-APP))/APP)); if(t>=off && t<off+REL) a=Math.max(a, 0.48*(1-ease((t-off)/REL))); } return a; }
function handAt(h, t, tt){
  if(t<h.enter || t>h.exit+900) return null;
  const b=(t-plan.lead)/plan.spb, U0=1;
  const revV=h.fn==='fx' ? 0.45 : lerpCurve(h.rev, b, 0.45), Z=sizeFor(revV);
  let x= h.fn==='fx' ? (h.x ?? 0.2)*W() : h.volX(lerpCurve(h.vol, b, 0.7));
  if(h.fn==='fx' && h.side==='R') x=(h.x ?? 0.8)*W();
  x+=Math.sin(tt*0.00083+(h.side==='L'?1.3:0))*W()*0.006;
  let y=yAt(h,t)+Math.sin(tt*0.0011+(h.side==='L'?2:0))*H()*0.004;
  let rise= t<h.enter+900 ? 1-ease((t-h.enter)/900) : t>h.exit ? ease((t-h.exit)/900) : 0;
  for(const te of plan.outs||[]){ const d=Math.abs(t-te); if(d<900) return null; if(d<1500) rise=Math.max(rise, 1-ease((d-900)/600)); }   // out of the frame for the menu
  y+=rise*H()*0.75;
  const amt=h.iv.map(iv=>amtAt(iv,t)), idle=[0,1,2,3].map(f=>0.06+0.05*Math.sin(tt*0.0009+f*1.7));
  const rot=h.rot+Math.sin(tt*0.0005+(h.side==='L'?0.7:0))*0.04;
  /* the hand's size that gives Light's depth law the planned reverb (the plain law: wrist → middle base; the hand setup's law: its own size) */
  /* Light reads the note (and the theremin's pitch) at the pinching finger's TIP, which sits a little off the thumb: the hand is shifted so that
     tip is at the planned height (in step with the pinch, so the hand does not jump) */
  const fp=amt.reduce((b,a,i)=>a>amt[b]?i:b, 0), k=amt[fp]>=0.999 ? 1 : 0;
  /* the founder (2026-11-30): in a clip the whole hand stays in the frame (a viewer must see what it does) — a hand that would cross the left or
     right edge is moved in (so it plays a little softer; the clip's loudness is raised afterwards, perform.mjs) */
  const pts=u=>{ const P=handPoints({ side:h.side, x, y, unit:u, rot, amt, idle }), dy=k*(y-P[TIPS[fp]].Y), m=W()*0.03;
    let lo=Infinity, hi=-Infinity; for(const p of P){ lo=Math.min(lo,p.X); hi=Math.max(hi,p.X); }
    const dx= lo<m ? m-lo : hi>W()-m ? (W()-m)-hi : 0;
    return P.map(p=>({ x:rawX(p.X+dx), y:rawY(p.Y+dy), z:0 })); };
  const p1=pts(100);
  return pts(100*Z.target/Z.size(p1));
}
export function handsAt(t, tt=t){ const lms=[], hds=[];
  for(const h of plan.hands){ const lm=handAt(h, t, tt); if(!lm) continue; lms.push(lm); hds.push([{ categoryName:h.key, score:0.97, index:h.side==='L'?0:1, displayName:h.key }]); }
  return { landmarks:lms, handednesses:hds, handedness:hds, worldLandmarks:lms.map(()=>[]) };
}
/* the plan's own check: on the generated points, Light's pinch law (its distances, its hysteresis) touches exactly the planned fingers */
function selfCheck(){ const bad=[];
  for(const h of plan.hands){ let prev=new Set(), miss=0, first=null;
    for(let t=h.enter; t<h.exit; t+=4){ const lm=handAt(h,t,t); if(!lm) continue; const r=pinchRatios(lm), now=new Set();
      TIPS.forEach((tp,i)=>{ const v=r[tp]; if(prev.has(i) ? v<=LIGHT_PINCH.off[i] : v<LIGHT_PINCH.on[i]) now.add(i); });
      const want=new Set([0,1,2,3].filter(f=>h.iv[f].some(([a,z])=>t>=a && t<z)));
      const edge=[0,1,2,3].some(f=>h.iv[f].some(([a,z])=>Math.abs(t-a)<9 || Math.abs(t-z)<9));
      if(!edge && [...want].sort().join()!==[...now].sort().join()){ miss++; if(!first) first={ t:Math.round(t), want:[...want], got:[...now], r:TIPS.map(tp=>+r[tp].toFixed(3)) }; }
      prev=now; }
    if(miss) bad.push({ side:h.side, miss, first }); }
  return bad; }

/* ── the run ── */
let T0=null, log=[], fstat=[], revLog=[], evQ=[];
const plannedRev=(k,t)=>{ const h=plan.hands.find(x=>x.key[0]===k); return h ? lerpCurve(h.rev,(t-plan.lead)/plan.spb,0.45).toFixed(2) : '-'; };
/* the piece's settings, then its changes between phrases (a person taps the menu while the hands are out: Light silences the notes first) */
function applyChange(c){ if(c.field) setField(c.field); if(c.scale) setScale(c.scale); if(c.key!=null) setKey(c.key);
  for(const side of ['L','R']){ if(c.hands&&c.hands[side]) setHand(side, c.hands[side]); }
  for(const side of ['L','R']){ if(c.timbre&&c.timbre[side]) setTimbre(c.timbre[side], side); if(c.oct&&c.oct[side]!=null) setOct(side, c.oct[side]); }
  if(c.fx) for(const k in c.fx){ const p=(fxParamsOf(chainKeyOf('ld'),FX_ID[k])||[])[0]; if(p) p.set(Math.max(0,Math.min(1,c.fx[k]))); } }   // the effects as the effects hand left them before the clip
let PIECE=null;
const applyUpTo=b=>{ applyChange(PIECE.setup); for(const e of PIECE.events||[]) if(e.beat<=b) applyChange(e); };
export async function prepare(piece){
  PIECE=piece; applyChange(piece.setup);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  CALREC=null; if(lightCalOn()){ try{ CALREC=JSON.parse(localStorage.getItem('handsong.light.lightHand')||'{}')[calKey()]||null; }catch(e){} }
  compile(piece); applyChange(piece.setup);
  /* the sound check before the clip: each timbre the piece uses plays one silent note, so its voices are built now, not at its first note (Light
     builds a timbre's voices when it first sounds — a short stall that would make that note late in the recording) */
  const ids=new Set(); for(const c of [piece.setup, ...(piece.events||[])]) for(const side of ['L','R']) if(c.timbre&&c.timbre[side]) ids.add(c.timbre[side]);
  for(const id of ids){ const inst=timbreIdx('ld', id); if(inst==null) continue; lightNoteOn('warm:'+id, { deg:0, oct:1, vol:0, fx:null, inst }, null); await new Promise(r=>setTimeout(r,120)); lightNoteOff('warm:'+id); }
  await new Promise(r=>setTimeout(r,300));
  const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], nm=m=>NN[Math.round(m)%12]+(Math.floor(Math.round(m)/12)-1);
  const range={}; for(const side of ['L','R']){ const m=slotsOf(side).map(s=>s.midi); range[side]=nm(Math.min(...m))+'–'+nm(Math.max(...m)); }
  const fxNow={}; for(const k in FX_ID){ const p=(fxParamsOf(chainKeyOf('ld'),FX_ID[k])||[])[0]; fxNow[k]=p ? +p.get().toFixed(3) : null; }
  return { fx:fxNow, cal:CALREC, durMs:Math.round(plan.durMs), warn:plan.warn, notes:plan.notes.length, check:selfCheck(), W:W(), H:H(), range };
}
export function arm(){   // the run begins when the clip begins recording (after its 3-2-1)
  log=[]; T0=null; fstat=[]; evQ=(PIECE.events||[]).map(e=>({ t:plan.lead+e.beat*plan.spb, e })).sort((a,b)=>a.t-b.t);
  lightNoteTapSet((kind,args)=>{ if(T0==null) return; const p=args[1], live=args[2]; log.push([performance.now()-T0, kind, args[0], p ? { vol:p.vol, midi: live!=null ? midiOfHz(live) : midiOfHz(hzOf(p.deg,p.oct)) } : null, live]); });   // the pitch read at the call (a later change of key or scale must not re-price it)
  window.__perfHands=ts=>{ if(T0==null){ if(window.__norec || lightClipDbg().mode==='rec') T0=performance.now(); else return { landmarks:[], handednesses:[], handedness:[], worldLandmarks:[] }; } fstat.push([ts, performance.now()]); while(evQ.length && ts-T0>=evQ[0].t) applyChange(evQ.shift().e); if(fstat.length%40===0) revLog.push([Math.round(ts-T0), ...lightHandsView().filter(v=>v.pinch).map(v=>v.key[0]+':'+v.rev.toFixed(2)+'/'+plannedRev(v.key[0],ts-T0))]); return handsAt(ts-T0, ts); };
}
export const started=()=>T0;
export const planDbg=()=>plan.notes.map(n=>[n.side, n.midi, Math.round(n.on), Math.round(n.off), n.finger, n.octLabel]);   // diagnostics: the planned notes (side, midi, on, off ms, finger, band label)
let vid=0; const lastIns=new Map(); export const voiceLog=[];   // diagnostics: which pooled voice took each fresh note, its timbre before, its volume gain at the attack
export function voiceWatch(){ voiceLog.length=0; const seen=new Set(); lightNoteTapSet((kind,args)=>{ const own=args[0]; if(kind!=='leadOn'){ seen.delete(own); return; } if(seen.has(own)) return; seen.add(own);
  const before=Object.values(leadHold); queueMicrotask(()=>{ const v=leadHold[own]; if(!v) return; if(v.__id==null) v.__id=++vid; const was=lastIns.get(v.__id); lastIns.set(v.__id, v.ins); voiceLog.push([Math.round(performance.now()-(T0||0)), own.slice(-3), v.__id, (was!=null&&was!==v.ins? was+'>' : '')+v.ins, +v.vol.gain.value.toFixed(3), +args[1].vol.toFixed(3)]); }); }); }
export const tapLog=()=>log.map(([t,k,own,p])=>[Math.round(t),k,own,p&&+p.vol.toFixed(3),p&&+p.midi.toFixed(1)]);   // diagnostics: each note call with its volume
export async function describeNow(){ const D=await import('./describe.js'); return D.describe(PIECE, plan); }
export function verify(cut=0){
  lightNoteTapSet(null);
  /* the sounding notes from the tap: an owner sounds from its first call until its off; a new pitch on the same owner = a new note (a slide) */
  const segs=[], open=new Map();
  for(const [t,kind,own,p,live] of log){
    if(kind==='leadOn'){ const m=p.midi, o=open.get(own);
      if(!o || (live==null && Math.abs(o.midi-m)>0.05)){ if(o) o.t1=t; const n={ own, side:own.split(':')[1], midi:m, t0:t, t1:null, live:live!=null }; segs.push(n); open.set(own,n); } }
    else { const o=open.get(own); if(o){ o.t1=t; open.delete(own); } } }
  const used=new Set(), res={ planned:0, matched:0, missing:[], extra:0, maxLate:0, maxEarly:0 };
  const liveAt=(side,a,z)=>{ const v=log.filter(([t,k,own,,live])=>k==='leadOn' && live!=null && own.split(':')[1]===side && t>=a && t<=z).map(e=>midiOfHz(e[4])).sort((p,q)=>p-q); return v.length ? v[v.length>>1] : null; };
  res.glides=0;
  for(const n of plan.notes){ if(n.fx || (cut && n.on>cut)) continue; res.planned++;
    if(n.glideIn){ const m=liveAt(n.side, n.on+60, n.on+260); if(m!=null && Math.abs(m-n.midi)<0.6){ res.matched++; res.glides++; } else res.missing.push({ side:n.side, midi:n.midi, on:Math.round(n.on), glide:m }); continue; }
    const c=segs.find(s=>!used.has(s) && s.side===n.side && (s.live ? Math.abs(s.midi-n.midi)<0.6 : Math.abs(s.midi-n.midi)<0.05) && Math.abs(s.t0-n.on)<60);
    if(!c){ res.missing.push({ side:n.side, midi:n.midi, on:Math.round(n.on) }); continue; }
    used.add(c); res.matched++; const d=c.t0-n.on; res.maxLate=Math.max(res.maxLate,d); res.maxEarly=Math.min(res.maxEarly,d); }
  const ex=segs.filter(s=>!used.has(s) && !s.live && (!cut || s.t0<=cut)); res.extra=ex.length; res.extraSample=ex.slice(0,10).map(s=>({ side:s.side, own:s.own, midi:+s.midi.toFixed(2), t0:Math.round(s.t0), t1:Math.round(s.t1) }));
  const lag=fstat.map(([ts,n])=>n-ts).sort((a,b)=>a-b), gaps=fstat.slice(1).map((x,i)=>x[0]-fstat[i][0]).sort((a,b)=>a-b), q=(A,f)=>A.length ? Math.round(A[Math.min(A.length-1, Math.floor(A.length*f))]) : null;
  res.frames={ n:fstat.length, lag50:q(lag,0.5), lag95:q(lag,0.95), lagMax:q(lag,1), gap50:q(gaps,0.5), gap95:q(gaps,0.95), gapMax:q(gaps,1), over50:gaps.filter(g=>g>50).length };
  res.rev=revLog.filter(r=>r.length>1).slice(0,12);
  /* the effects hand: where each effect it moved stands at the end, against the plan */
  const fxEnd={}; for(const n of plan.notes) if(n.fx && !cut) fxEnd[n.fx]=n.to;
  res.fx=Object.entries(fxEnd).map(([k,to])=>{ const p=(fxParamsOf(chainKeyOf('ld'),FX_ID[k])||[])[0]; return { k, to:+to.toFixed(2), got:p ? +p.get().toFixed(2) : -1 }; }); res.fxBad=res.fx.filter(x=>Math.abs(x.to-x.got)>0.1);
  res.missing=res.missing.slice(0,12); res.maxLate=Math.round(res.maxLate); res.maxEarly=Math.round(res.maxEarly);
  return res;
}
